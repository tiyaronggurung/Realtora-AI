import { useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect } from "react";
import { addDays, subDays, addWeeks, subWeeks } from "date-fns";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth, addMonths, subMonths, startOfDay, isBefore, isToday, getDay, startOfWeek, endOfWeek, set } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Plus, Calendar, Trash2, GripVertical, Clock, Instagram, Facebook, Youtube, Check, X, Image, Video, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { useRealtimePosts } from "@/hooks/use-realtime-posts";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";


// Calm luxury easing curve
const calmEasing = [0.16, 1, 0.3, 1] as const;

// TikTok icon
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

const platformIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
  tiktok: TikTokIcon,
};

const platformColors: Record<string, string> = {
  instagram: "bg-gradient-to-r from-purple-500 to-pink-500",
  facebook: "bg-blue-600",
  youtube: "bg-red-600",
  tiktok: "bg-foreground",
};

interface ScheduledPost {
  id: string;
  content: string;
  caption: string | null;
  platforms: string[];
  scheduled_for: string;
  status: string;
  topic: string | null;
  media_url: string | null;
  hook: string | null;
}

interface ContentCalendarProps {
  onScheduleNew?: (date: Date) => void;
}

type TimeFormat = "12h" | "24h";

// Generate time slots in 30-minute intervals
const generateTimeSlots = (format: TimeFormat): { time: string; hour: number; minute: number }[] => {
  const slots = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const date = new Date();
      date.setHours(hour, minute, 0, 0);
      slots.push({
        time: format === "12h" 
          ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
          : date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
        hour,
        minute,
      });
    }
  }
  return slots;
};

export function ContentCalendar({ onScheduleNew }: ContentCalendarProps) {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [timeFormat, setTimeFormat] = useState<TimeFormat>("12h");
  const [posts, setPosts] = useState<ScheduledPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<ScheduledPost | null>(null);
  // Used only for drag-and-drop drop-target highlighting (avoid hover state to prevent flicker)
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [draggedPost, setDraggedPost] = useState<ScheduledPost | null>(null);
  const [currentTimeSlot, setCurrentTimeSlot] = useState<string | null>(null);
  // Reschedule confirmation state
  const [pendingReschedule, setPendingReschedule] = useState<{
    post: ScheduledPost;
    newDate: Date;
  } | null>(null);
  // Two-step cross-day reschedule: first pick a day, then pick a time
  const [pendingDayChange, setPendingDayChange] = useState<{
    post: ScheduledPost;
    targetDay: Date;
  } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const timeSlots = useMemo(() => generateTimeSlots(timeFormat), [timeFormat]);

  // Calculate current nearest 30-min slot index
  const getCurrentSlotIndex = () => {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();
    return hour * 2 + (minute >= 30 ? 1 : 0); // 2 slots per hour
  };

  const getNearestTimeSlot = () => {
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();
    const nearestMinute = minute < 30 ? 0 : 30;
    return `${hour}-${nearestMinute}`;
  };

  // Filter time slots to show: 1 past slot + current + future slots (for today)
  const visibleTimeSlots = useMemo(() => {
    if (!isToday(selectedDate)) {
      return timeSlots; // Show all slots for other days
    }
    
    const currentIndex = getCurrentSlotIndex();
    const startIndex = Math.max(0, currentIndex - 1); // 1 slot before (30 mins past)
    return timeSlots.slice(startIndex); // From 30 mins before to end of day
  }, [timeSlots, selectedDate]);

  // Real-time updates
  useRealtimePosts((update) => {
    setPosts(prev => prev.map(p => p.id === update.id ? { ...p, status: update.status } : p));
  });

  // Calculate date range for fetching posts
  const dateRange = useMemo(() => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart);
    const calendarEnd = endOfWeek(monthEnd);
    return { start: calendarStart, end: calendarEnd, monthStart, monthEnd };
  }, [currentDate]);

  useEffect(() => {
    if (user) fetchPosts();
  }, [user, dateRange]);

  // Scroll to current time on mount and update current time slot
  useEffect(() => {
    // Set initial current time slot
    setCurrentTimeSlot(getNearestTimeSlot());
    
    // Scroll to current time - position at top
    if (scrollRef.current && isToday(selectedDate)) {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      const slotIndex = currentHour * 2 + (currentMinute >= 30 ? 1 : 0); // 2 slots per hour (30-min intervals)
      const scrollPosition = slotIndex * 46; // Approximate height per slot (44px + 1.5 gap)
      setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollPosition, behavior: 'smooth' });
      }, 300);
    }
    
    // Update current time slot every minute
    const interval = setInterval(() => {
      setCurrentTimeSlot(getNearestTimeSlot());
    }, 60000);
    
    return () => clearInterval(interval);
  }, [selectedDate]);

  // Keyboard navigation for calendar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape cancels drag
      if (e.key === 'Escape') {
        if (draggedPost) {
          setDraggedPost(null);
          setHoveredSlot(null);
          setHoveredDay(null);
          toast.info("Drag cancelled", { duration: 1500 });
          return;
        }
        // Also cancel pending dialogs
        if (pendingDayChange) {
          setPendingDayChange(null);
          return;
        }
        if (pendingReschedule) {
          setPendingReschedule(null);
          return;
        }
      }

      // Arrow keys for navigation (only when not in an input/textarea)
      const activeEl = document.activeElement;
      if (activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA') return;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          setSelectedDate(prev => subDays(prev, 1));
          break;
        case 'ArrowRight':
          e.preventDefault();
          setSelectedDate(prev => addDays(prev, 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedDate(prev => subWeeks(prev, 1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setSelectedDate(prev => addWeeks(prev, 1));
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [draggedPost, pendingDayChange, pendingReschedule]);

  // Auto-switch month when navigating to different month
  useEffect(() => {
    if (!isSameMonth(selectedDate, currentDate)) {
      setCurrentDate(selectedDate);
    }
  }, [selectedDate]);

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('scheduled_posts')
        .select('id, content, caption, platforms, scheduled_for, status, topic, media_url, hook')
        .eq('user_id', user?.id)
        .gte('scheduled_for', dateRange.start.toISOString())
        .lte('scheduled_for', dateRange.end.toISOString())
        .order('scheduled_for', { ascending: true });

      if (error) throw error;
      setPosts(data || []);
    } catch (error) {
      console.error("Error fetching posts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      const { error } = await supabase
        .from('scheduled_posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;
      setPosts(prev => prev.filter(p => p.id !== postId));
      setSelectedPost(null);
      toast.success("Post deleted");
    } catch (error) {
      console.error("Error deleting post:", error);
      toast.error("Failed to delete post");
    }
  };

  // Get calendar days
  const calendarDays = useMemo(() => {
    return eachDayOfInterval({ start: dateRange.start, end: dateRange.end });
  }, [dateRange]);

  const getPostsForDay = (date: Date) => {
    return posts.filter(post => isSameDay(new Date(post.scheduled_for), date));
  };

  const getPostsForTimeSlot = (hour: number, minute: number) => {
    return posts.filter(post => {
      const postDate = new Date(post.scheduled_for);
      return isSameDay(postDate, selectedDate) && 
             postDate.getHours() === hour && 
             postDate.getMinutes() >= minute && 
             postDate.getMinutes() < minute + 30;
    });
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'posted': return 'bg-emerald-500/90 text-white';
      case 'failed': return 'bg-red-500/90 text-white';
      case 'processing': return 'bg-amber-500/90 text-white';
      default: return 'bg-primary/90 text-primary-foreground';
    }
  };

  const canSchedule = (day: Date) => {
    const today = startOfDay(new Date());
    return !isBefore(startOfDay(day), today);
  };

  // Handle time slot click
  const handleTimeSlotClick = (hour: number, minute: number) => {
    if (!canSchedule(selectedDate)) return;
    
    const scheduledTime = set(selectedDate, { hours: hour, minutes: minute, seconds: 0 });
    onScheduleNew?.(scheduledTime);
  };

  // Drag handlers for rescheduling
  const handleDragStart = (post: ScheduledPost, e: React.DragEvent) => {
    setDraggedPost(post);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", post.id);
    
    // Create a custom drag image for a premium feel
    const dragEl = e.currentTarget as HTMLElement;
    const rect = dragEl.getBoundingClientRect();
    
    // Create a styled clone for the drag image
    const clone = dragEl.cloneNode(true) as HTMLElement;
    clone.style.cssText = `
      position: fixed;
      top: -1000px;
      left: -1000px;
      transform: scale(1.05);
      opacity: 0.95;
      box-shadow: 0 20px 40px -10px rgba(0,0,0,0.3);
      border-radius: 8px;
      pointer-events: none;
      z-index: 9999;
    `;
    document.body.appendChild(clone);
    e.dataTransfer.setDragImage(clone, rect.width / 2, rect.height / 2);
    
    // Clean up clone after drag starts
    requestAnimationFrame(() => {
      setTimeout(() => clone.remove(), 0);
    });
  };

  const handleDragEnd = () => {
    setDraggedPost(null);
    setHoveredSlot(null);
    setHoveredDay(null);
  };

  const handleDrop = (hour: number, minute: number, e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedPost || !canSchedule(selectedDate)) {
      setDraggedPost(null);
      setHoveredSlot(null);
      return;
    }

    const newDate = set(selectedDate, { hours: hour, minutes: minute, seconds: 0 });
    const oldDate = new Date(draggedPost.scheduled_for);

    // Check if dropping in the same slot
    if (oldDate.getHours() === hour && 
        Math.floor(oldDate.getMinutes() / 30) === Math.floor(minute / 30) &&
        isSameDay(oldDate, selectedDate)) {
      setDraggedPost(null);
      setHoveredSlot(null);
      return;
    }

    // Show confirmation dialog
    setPendingReschedule({ post: draggedPost, newDate });
    setDraggedPost(null);
    setHoveredSlot(null);
  };

  const confirmReschedule = async () => {
    if (!pendingReschedule) return;

    const { post, newDate } = pendingReschedule;

    // Optimistic update
    setPosts(prev => prev.map(p => 
      p.id === post.id ? { ...p, scheduled_for: newDate.toISOString() } : p
    ));

    try {
      const { error } = await supabase
        .from('scheduled_posts')
        .update({ scheduled_for: newDate.toISOString() })
        .eq('id', post.id);

      if (error) throw error;
      const oldDate = new Date(post.scheduled_for);
      const dateChanged = !isSameDay(oldDate, newDate);
      toast.success(
        dateChanged 
          ? `Moved to ${format(newDate, 'MMM d')} at ${format(newDate, 'h:mm a')}`
          : `Rescheduled to ${format(newDate, 'h:mm a')}`, 
        {
          icon: "📅",
          duration: 2000,
        }
      );
    } catch (error) {
      console.error("Error rescheduling post:", error);
      toast.error("Failed to reschedule");
      // Revert
      fetchPosts();
    }
    setPendingReschedule(null);
  };

  const cancelReschedule = () => {
    setPendingReschedule(null);
  };

  // Drag handlers for day cells (cross-day rescheduling)
  const handleDayDragOver = (day: Date, e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedPost || !canSchedule(day)) return;
    setHoveredDay(day.toISOString());
  };

  const handleDayDragLeave = () => {
    setHoveredDay(null);
  };

  const handleDayDrop = (day: Date, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedPost || !canSchedule(day)) {
      setDraggedPost(null);
      setHoveredDay(null);
      return;
    }

    const oldDate = new Date(draggedPost.scheduled_for);

    // Check if dropping on the same day
    if (isSameDay(oldDate, day)) {
      setDraggedPost(null);
      setHoveredDay(null);
      return;
    }

    // Open time picker for the new day (two-step flow)
    setPendingDayChange({ post: draggedPost, targetDay: day });
    setDraggedPost(null);
    setHoveredDay(null);
  };

  // Handle time slot selection in two-step flow
  const handleTimeSlotSelect = (hour: number, minute: number) => {
    if (!pendingDayChange) return;
    
    const newDate = set(pendingDayChange.targetDay, { hours: hour, minutes: minute, seconds: 0 });
    setPendingReschedule({ post: pendingDayChange.post, newDate });
    setPendingDayChange(null);
  };

  const cancelDayChange = () => {
    setPendingDayChange(null);
  };

  const weekDays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  // Post preview component
  const PostPreviewCard = ({ post }: { post: ScheduledPost }) => (
    <div className="space-y-3 min-w-[280px]">
      {post.media_url && (
        <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
          {post.media_url.includes('.mp4') || post.media_url.includes('video') ? (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <Video className="w-8 h-8 text-muted-foreground" />
            </div>
          ) : (
            <img src={post.media_url} alt="Post media" className="w-full h-full object-cover" />
          )}
        </div>
      )}
      
      {post.hook && (
        <p className="font-medium text-sm text-foreground line-clamp-2">{post.hook}</p>
      )}
      
      <p className="text-xs text-muted-foreground line-clamp-3">
        {post.caption || post.content || "No caption"}
      </p>
      
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <div className="flex items-center gap-1.5">
          {post.platforms.slice(0, 3).map(platform => {
            const Icon = platformIcons[platform];
            return Icon ? (
              <div key={platform} className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center text-white",
                platformColors[platform]
              )}>
                <Icon className="w-3.5 h-3.5" />
              </div>
            ) : null;
          })}
        </div>
        <Badge variant="secondary" className={cn(
          "capitalize text-xs",
          post.status === 'posted' && "bg-emerald-500/10 text-emerald-600",
          post.status === 'failed' && "bg-red-500/10 text-red-600",
          post.status === 'processing' && "bg-amber-500/10 text-amber-600",
          post.status === 'pending' && "bg-primary/10 text-primary"
        )}>
          {post.status}
        </Badge>
      </div>
    </div>
  );

  const selectedDayPosts = getPostsForDay(selectedDate);

  // Memoized Month Calendar Panel - only re-renders when calendar-specific state changes
  const monthCalendarContent = useMemo(() => (
    <>
      {/* Month Header */}
      <div className="px-4 h-14 border-b border-border flex items-center">
        <div className="flex items-center justify-between w-full">
          <motion.h2 
            key={format(currentDate, 'MMMM yyyy')}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, ease: calmEasing }}
            className="text-base font-semibold text-foreground"
          >
            <span className="text-primary">{format(currentDate, 'MMMM')}</span>{' '}
            <span className="text-muted-foreground">{format(currentDate, 'yyyy')}</span>
          </motion.h2>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCurrentDate(prev => subMonths(prev, 1))}
              className="h-7 w-7 rounded-full hover:bg-accent"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCurrentDate(prev => addMonths(prev, 1))}
              className="h-7 w-7 rounded-full hover:bg-accent"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Week Day Headers */}
      <div className="grid grid-cols-7 px-3 pt-2">
        {weekDays.map((day) => (
          <div 
            key={day} 
            className="text-center text-[11px] font-medium text-muted-foreground py-2"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="px-3 pb-3 flex-1 flex flex-col">
        <div className="grid grid-cols-7 gap-1 flex-1">
          {calendarDays.map((day) => {
            const dayPosts = getPostsForDay(day);
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isTodayDate = isToday(day);
            const isSelected = isSameDay(day, selectedDate);
            const isWeekend = getDay(day) === 0 || getDay(day) === 6;
            const hasPosts = dayPosts.length > 0;
            const isDragOver = hoveredDay === day.toISOString() && canSchedule(day);

            return (
              <button
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                onDragOver={(e) => handleDayDragOver(day, e)}
                onDragLeave={handleDayDragLeave}
                onDrop={(e) => handleDayDrop(day, e)}
                className={cn(
                  "relative flex flex-col items-center justify-center rounded-lg min-h-[36px]",
                  "transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  "hover:bg-accent/50 focus:outline-none focus:ring-1 focus:ring-primary/50",
                  isCurrentMonth ? "text-foreground" : "text-muted-foreground/40",
                  isWeekend && isCurrentMonth && "text-muted-foreground/70",
                  isSelected && !isTodayDate && "bg-foreground text-background hover:bg-foreground/90",
                  isTodayDate && "bg-card ring-1 ring-primary text-foreground font-semibold",
                  isTodayDate && isSelected && "bg-primary text-primary-foreground ring-0",
                  // Premium drag-over effect with scale, glow and pulse
                  isDragOver && "ring-2 ring-primary bg-primary/15 scale-110 shadow-lg shadow-primary/25 z-10 animate-[pulse-subtle_1.5s_ease-in-out_infinite]",
                  draggedPost && canSchedule(day) && !isDragOver && "hover:scale-105 hover:bg-primary/5"
                )}
              >
                {/* Haptic pulse ring overlay */}
                {isDragOver && (
                  <span className="absolute inset-0 rounded-lg ring-2 ring-primary/50 animate-[ping-subtle_1.2s_ease-out_infinite] pointer-events-none" />
                )}
                <span className="text-sm">{format(day, 'd')}</span>
                
                {/* Post indicator dot */}
                {hasPosts && (
                  <div
                    className={cn(
                      "absolute bottom-1 w-1.5 h-1.5 rounded-full",
                      isSelected ? "bg-current opacity-60" : "bg-primary"
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Month Stats Footer */}
      <div className="px-4 py-3 border-t border-border bg-muted/30">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-muted-foreground">
                {posts.filter(p => p.status === 'pending').length} pending
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-muted-foreground">
                {posts.filter(p => p.status === 'posted').length} posted
              </span>
            </div>
          </div>
          <span className="text-muted-foreground font-medium">
            {posts.length} total
          </span>
        </div>
      </div>
    </>
  ), [currentDate, selectedDate, calendarDays, posts, hoveredDay, draggedPost]);

  // Shared Time Slots Panel content - wrapped in fragment for clean rendering
  const timeSlotsContent = (
    <>
      {/* Selected Day Header */}
      <div className="px-4 h-14 border-b border-border flex items-center justify-between flex-shrink-0">
        <motion.div
          key={format(selectedDate, 'yyyy-MM-dd')}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, ease: calmEasing }}
        >
          <h3 className="text-base font-semibold text-foreground">
            {format(selectedDate, 'EEE')}{' '}
            <span className="text-muted-foreground">{format(selectedDate, 'd')}</span>
          </h3>
        </motion.div>
        
        {/* 12h/24h Toggle */}
        <div className="relative flex items-center bg-muted rounded-md p-0.5 w-[72px] flex-shrink-0">
          {/* Animated background indicator */}
          <motion.div
            className="absolute inset-y-0.5 w-[calc(50%-2px)] bg-background rounded shadow-sm pointer-events-none"
            initial={false}
            animate={{ x: timeFormat === "12h" ? 2 : "calc(100% + 2px)" }}
            transition={{ duration: 0.25, ease: calmEasing }}
          />
          <button
            onClick={() => setTimeFormat("12h")}
            className={cn(
              "relative z-10 px-2 py-1 rounded text-xs font-medium transition-colors duration-200",
              timeFormat === "12h" 
                ? "text-foreground" 
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            12h
          </button>
          <button
            onClick={() => setTimeFormat("24h")}
            className={cn(
              "relative z-10 px-2 py-1 rounded text-xs font-medium transition-colors duration-200",
              timeFormat === "24h" 
                ? "text-foreground" 
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            24h
          </button>
        </div>
      </div>

      {/* Scrollable Time Slots */}
      <div className="flex-1 min-h-0 overflow-hidden" ref={scrollRef}>
        <ScrollArea className="h-full">
        <div className="p-4 space-y-1.5">
          {visibleTimeSlots.map(({ time, hour, minute }, idx) => {
            const slotPosts = getPostsForTimeSlot(hour, minute);
            const isDropTarget = !!draggedPost && hoveredSlot === `${hour}-${minute}`;
            const isCurrentSlot = isToday(selectedDate) && currentTimeSlot === `${hour}-${minute}`;
            const isPastSlot = !canSchedule(selectedDate) || (
              isToday(selectedDate) && 
              (hour < new Date().getHours() || 
                (hour === new Date().getHours() && minute < new Date().getMinutes())
              )
            );

              return (
                <div
                  key={`${hour}-${minute}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setHoveredSlot(`${hour}-${minute}`);
                  }}
                  onDragLeave={() => {
                    // Clear drop target highlight when leaving a slot during drag.
                    if (draggedPost) setHoveredSlot(null);
                  }}
                  onDrop={(e) => handleDrop(hour, minute, e)}
                  onClick={() => !isPastSlot && slotPosts.length === 0 && handleTimeSlotClick(hour, minute)}
                  className={cn(
                    "group relative rounded-lg border bg-card cursor-pointer overflow-hidden",
                    "transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    // Fixed height and width constraints so every time slot is identical
                    "h-16 min-h-[4rem] max-h-[4rem] lg:h-14 lg:min-h-[3.5rem] lg:max-h-[3.5rem] flex items-stretch",
                    slotPosts.length > 0 
                      ? "border-border shadow-sm" 
                      : "border-border/50 hover:border-border hover:shadow-sm",
                    // Keep identical sizing; highlight via bg + left accent only (no thicker rings).
                    isCurrentSlot && "bg-primary/5 before:content-[''] before:absolute before:left-0 before:top-0 before:h-full before:w-1 before:bg-primary before:pointer-events-none",
                    // Pure CSS hover (no React state) to prevent flicker while moving between slots
                    !isPastSlot && slotPosts.length === 0 && !isCurrentSlot && "hover:border-primary/50 hover:bg-primary/5 hover:shadow-md",
                    // Drag drop target highlight - enhanced with scale, glow and pulse
                    isDropTarget && !isPastSlot && "border-primary bg-primary/10 shadow-lg shadow-primary/20 scale-[1.02] animate-[pulse-subtle_1.5s_ease-in-out_infinite]",
                    isPastSlot && !isCurrentSlot && "opacity-40 cursor-not-allowed bg-muted/30",
                    draggedPost && !isPastSlot && "hover:border-primary hover:bg-primary/10 hover:shadow-lg hover:shadow-primary/10 hover:scale-[1.01]"
                  )}
                >
                {/* Haptic pulse ring overlay for drop target */}
                {isDropTarget && !isPastSlot && (
                  <span className="absolute inset-0 rounded-lg ring-2 ring-primary/40 animate-[ping-subtle_1.2s_ease-out_infinite] pointer-events-none" />
                )}
                {/* Time Label */}
                <div className={cn(
                  "w-20 min-w-[5rem] h-full flex items-center justify-center border-r border-border/50 bg-muted/30 transition-colors flex-shrink-0",
                  slotPosts.length > 0 && "bg-muted/50"
                )}>
                  <span className={cn(
                    "text-xs font-medium whitespace-nowrap tabular-nums",
                    slotPosts.length > 0 ? "text-foreground" : "text-muted-foreground"
                  )}>
                    {time}
                  </span>
                </div>

                {/* Slot Content - Stacked tiny titles within fixed box */}
                <div className="flex-1 px-2 h-full flex items-center min-w-0 overflow-hidden">
                  {slotPosts.length > 0 ? (
                    <div className="flex flex-col justify-center gap-0.5 w-full min-w-0 py-1 overflow-hidden max-w-full">
                      {slotPosts.slice(0, 3).map((post) => (
                        <HoverCard key={post.id} openDelay={300} closeDelay={100}>
                          <HoverCardTrigger asChild>
                            <Dialog>
                              <DialogTrigger asChild>
                                <div
                                  draggable={post.status === 'pending'}
                                  onDragStart={(e) => handleDragStart(post, e as React.DragEvent)}
                                  onDragEnd={handleDragEnd}
                                  className={cn(
                                    "flex items-start gap-1.5 px-2 py-0.5 rounded text-xs cursor-pointer max-w-full overflow-hidden min-w-0",
                                    "transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                                    getStatusStyles(post.status),
                                    post.status === 'pending' && "cursor-grab active:cursor-grabbing hover:scale-[1.02] hover:shadow-lg",
                                    draggedPost?.id === post.id && "opacity-40 scale-95"
                                  )}
                                >
                                  {post.platforms.slice(0, 1).map(platform => {
                                    const Icon = platformIcons[platform];
                                    return Icon ? <Icon key={platform} className="w-3 h-3 flex-shrink-0 opacity-80" /> : null;
                                  })}
                                  <span
                                    className="font-medium block min-w-0 whitespace-normal break-words leading-snug"
                                    style={{
                                      display: "-webkit-box",
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: "vertical",
                                      overflow: "hidden",
                                    }}
                                  >
                                    {post.hook || post.topic || "Post"}
                                  </span>
                                </div>
                              </DialogTrigger>

                              {/* Post Detail Dialog */}
                              <DialogContent className="sm:max-w-md bg-card border-border">
                                <DialogHeader className="pb-4 border-b border-border">
                                  <DialogTitle className="flex items-center gap-2 text-lg">
                                    <div className={cn("w-3 h-3 rounded-full", 
                                      post.status === 'posted' ? "bg-emerald-500" :
                                      post.status === 'failed' ? "bg-red-500" :
                                      post.status === 'processing' ? "bg-amber-500" : "bg-primary"
                                    )} />
                                    Scheduled Post
                                  </DialogTitle>
                                </DialogHeader>

                                <div className="space-y-5 py-4">
                                  {post.media_url && (
                                    <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                                      {post.media_url.includes('.mp4') || post.media_url.includes('video') ? (
                                        <video src={post.media_url} className="w-full h-full object-cover" controls />
                                      ) : (
                                        <img src={post.media_url} alt="Post media" className="w-full h-full object-cover" />
                                      )}
                                    </div>
                                  )}

                                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                                    <Calendar className="w-5 h-5 text-primary" />
                                    <div>
                                      <p className="font-medium text-foreground">
                                        {format(new Date(post.scheduled_for), 'EEEE, MMMM d, yyyy')}
                                      </p>
                                      <p className="text-sm text-muted-foreground">
                                        {format(new Date(post.scheduled_for), 'h:mm a')}
                                      </p>
                                    </div>
                                  </div>

                                  <div>
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Platforms</p>
                                    <div className="flex flex-wrap gap-2">
                                      {post.platforms.map(platform => {
                                        const Icon = platformIcons[platform];
                                        return (
                                          <div key={platform} className={cn(
                                            "flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium text-white",
                                            platformColors[platform] || "bg-muted"
                                          )}>
                                            {Icon && <Icon className="w-3.5 h-3.5" />}
                                            <span className="capitalize">{platform}</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {post.hook && (
                                    <div>
                                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Hook</p>
                                      <p className="text-foreground font-medium">{post.hook}</p>
                                    </div>
                                  )}

                                  {(post.caption || post.content) && (
                                    <div>
                                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Caption</p>
                                      <p className="text-sm text-foreground whitespace-pre-wrap line-clamp-6">
                                        {post.caption || post.content}
                                      </p>
                                    </div>
                                  )}

                                  <div className="flex items-center gap-3 pt-4 border-t border-border">
                                    <Badge variant="outline" className={cn(
                                      "capitalize",
                                      post.status === 'posted' && "border-emerald-500 text-emerald-600",
                                      post.status === 'failed' && "border-red-500 text-red-600",
                                      post.status === 'processing' && "border-amber-500 text-amber-600",
                                      post.status === 'pending' && "border-primary text-primary"
                                    )}>
                                      {post.status === 'posted' && <Check className="w-3 h-3 mr-1" />}
                                      {post.status === 'failed' && <X className="w-3 h-3 mr-1" />}
                                      {post.status === 'processing' && <Clock className="w-3 h-3 mr-1" />}
                                      {post.status}
                                    </Badge>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDeletePost(post.id)}
                                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                    >
                                      <Trash2 className="w-4 h-4 mr-1.5" />
                                      Delete
                                    </Button>
                                  </div>
                                </div>
                              </DialogContent>
                            </Dialog>
                          </HoverCardTrigger>

                          <HoverCardContent side="left" align="start" className="w-80 p-4 bg-card border-border shadow-xl" sideOffset={8}>
                            <PostPreviewCard post={post} />
                          </HoverCardContent>
                        </HoverCard>
                      ))}
                      {/* Show +N if more than 3 posts */}
                      {slotPosts.length > 3 && (
                        <span className="text-[10px] text-muted-foreground font-medium pl-2">
                          +{slotPosts.length - 3} more
                        </span>
                      )}
                    </div>
                  ) : (
                    /* Empty slot with smooth hover effect */
                    <div className={cn(
                      "flex items-center gap-2 text-primary transition-opacity duration-200",
                      !isPastSlot ? "opacity-0 group-hover:opacity-100" : "opacity-0"
                    )}>
                      <Plus className="w-4 h-4" />
                      <span className="text-sm font-medium">Schedule post</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        </ScrollArea>
      </div>
    </>
  );

  return (
    <>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: calmEasing }}
        className="bg-background rounded-xl border border-border overflow-hidden shadow-sm"
      >
        {/* Mobile & Tablet: Stacked layout (calendar on top, timeslots below) */}
        <div className="flex flex-col lg:hidden">
          <div className="w-full border-b border-border bg-card/50 flex flex-col">
            {monthCalendarContent}
          </div>
          <div className="flex flex-col min-w-0 bg-background h-[280px] md:h-[320px]">
            {timeSlotsContent}
          </div>
        </div>
        
        {/* Desktop: Fixed side-by-side 60/40 layout */}
        <div className="hidden lg:flex h-[400px]">
          <div className="w-[60%] h-full bg-card/50 flex flex-col overflow-hidden border-r border-border">
            {monthCalendarContent}
          </div>
          <div className="w-[40%] h-full flex flex-col min-w-0 bg-background overflow-hidden">
            {timeSlotsContent}
          </div>
        </div>
      </motion.div>

      {/* Time Slot Picker Dialog (Step 1 of two-step cross-day reschedule) */}
      <Dialog open={!!pendingDayChange} onOpenChange={(open) => !open && cancelDayChange()}>
        <DialogContent className="sm:max-w-sm bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Pick a Time
            </DialogTitle>
          </DialogHeader>
          
          {pendingDayChange && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-muted/50 text-sm">
                <p className="text-muted-foreground">Moving post to</p>
                <p className="font-medium text-foreground">
                  {format(pendingDayChange.targetDay, 'EEEE, MMMM d, yyyy')}
                </p>
              </div>
              
              <ScrollArea className="h-[240px] pr-2">
                <div className="space-y-1">
                  {timeSlots.map(({ time, hour, minute }) => {
                    const oldDate = new Date(pendingDayChange.post.scheduled_for);
                    const isOriginalTime = oldDate.getHours() === hour && 
                      Math.floor(oldDate.getMinutes() / 30) === Math.floor(minute / 30);
                    
                    return (
                      <button
                        key={`${hour}-${minute}`}
                        onClick={() => handleTimeSlotSelect(hour, minute)}
                        className={cn(
                          "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all duration-200",
                          "hover:bg-accent focus:outline-none focus:ring-1 focus:ring-primary/50",
                          isOriginalTime && "bg-primary/10 border border-primary/20"
                        )}
                      >
                        <span className="font-medium">{time}</span>
                        {isOriginalTime && (
                          <Badge variant="secondary" className="text-xs">
                            Original time
                          </Badge>
                        )}
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reschedule Confirmation Dialog (Step 2 or direct time slot reschedule) */}
      <AlertDialog open={!!pendingReschedule} onOpenChange={(open) => !open && cancelReschedule()}>
        <AlertDialogContent className="sm:max-w-md bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Reschedule Post?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3">
              <p>Move this post to a new time:</p>
              {pendingReschedule && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 text-sm">
                  <div className="flex-1">
                    <p className="text-muted-foreground">From</p>
                    <p className="font-medium text-foreground">
                      {format(new Date(pendingReschedule.post.scheduled_for), 'EEE, MMM d · h:mm a')}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-muted-foreground">To</p>
                    <p className="font-medium text-primary">
                      {format(pendingReschedule.newDate, 'EEE, MMM d · h:mm a')}
                    </p>
                  </div>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelReschedule}>Keep Original</AlertDialogCancel>
            <AlertDialogAction onClick={confirmReschedule}>Reschedule</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
