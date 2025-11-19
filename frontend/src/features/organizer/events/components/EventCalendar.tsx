import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  MapPin,
} from "lucide-react";
import CalendarSidebar from "./CalendarSidebar";
import "./EventCalendar.scss";

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  image: string;
  status: "upcoming" | "past" | "pending" | "draft";
  category: string;
  description: string;
  price: number;
  attendees: number;
  color?: string;
  startTime?: string;
  endTime?: string;
}

interface Calendar {
  id: string;
  name: string;
  color: string;
  visible: boolean;
}

interface EventCalendarProps {
  events: Event[];
  onEventClick: (event: Event) => void;
}

type ViewMode = "day" | "week" | "month" | "year" | "schedule" | "4-days";

const EventCalendar: React.FC<EventCalendarProps> = ({
  events,
  onEventClick,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<ViewMode>("month");
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [showViewDropdown, setShowViewDropdown] = useState(false);
  const [calendars, setCalendars] = useState<Calendar[]>([
    { id: "my_calendar", name: "Lịch của tôi", color: "#9333ea", visible: true },
  ]);
  const [searchQuery, setSearchQuery] = useState("");
  const viewDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (viewDropdownRef.current && !viewDropdownRef.current.contains(event.target as Node)) {
        setShowViewDropdown(false);
      }
    };

    if (showViewDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showViewDropdown]);

  // Format date to YYYY-MM-DD for comparison
  const formatDateKey = (date: Date): string => {
    return date.toISOString().split("T")[0];
  };

  // Parse date string to Date
  const parseEventDate = (dateStr: string): Date | null => {
    try {
      if (dateStr.includes("/")) {
        const [day, month, year] = dateStr.split("/");
        return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      }
      return new Date(dateStr);
    } catch {
      return null;
    }
  };

  // Filter events by search query
  const filteredEvents = useMemo(() => {
    if (!searchQuery.trim()) {
      return events;
    }
    const query = searchQuery.toLowerCase().trim();
    return events.filter((event) => {
      const titleMatch = event.title?.toLowerCase().includes(query) || false;
      const descriptionMatch = event.description?.toLowerCase().includes(query) || false;
      const locationMatch = event.location?.toLowerCase().includes(query) || false;
      return titleMatch || descriptionMatch || locationMatch;
    });
  }, [events, searchQuery]);

  // Group events by date
  const eventsByDate = useMemo(() => {
    const grouped: { [key: string]: Event[] } = {};
    filteredEvents.forEach((event) => {
      const eventDate = parseEventDate(event.date);
      if (eventDate) {
        const key = formatDateKey(eventDate);
        if (!grouped[key]) {
          grouped[key] = [];
        }
        grouped[key].push(event);
      }
    });
    return grouped;
  }, [filteredEvents]);

  // Get events for a specific date
  const getEventsForDate = (date: Date): Event[] => {
    const key = formatDateKey(date);
    return eventsByDate[key] || [];
  };

  // Navigation
  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  const goToPrevious = () => {
    const newDate = new Date(currentDate);
    if (view === "month") {
      newDate.setMonth(newDate.getMonth() - 1);
    } else if (view === "week" || view === "4-days") {
      newDate.setDate(newDate.getDate() - 7);
    } else if (view === "day") {
      newDate.setDate(newDate.getDate() - 1);
    } else if (view === "year") {
      newDate.setFullYear(newDate.getFullYear() - 1);
    }
    setCurrentDate(newDate);
  };

  const goToNext = () => {
    const newDate = new Date(currentDate);
    if (view === "month") {
      newDate.setMonth(newDate.getMonth() + 1);
    } else if (view === "week" || view === "4-days") {
      newDate.setDate(newDate.getDate() + 7);
    } else if (view === "day") {
      newDate.setDate(newDate.getDate() + 1);
    } else if (view === "year") {
      newDate.setFullYear(newDate.getFullYear() + 1);
    }
    setCurrentDate(newDate);
  };

  // Get month/year text
  const getMonthYear = (): string => {
    return currentDate.toLocaleDateString("vi-VN", {
      month: "long",
      year: "numeric",
    });
  };

  // Check if date is today
  const isToday = (date: Date): boolean => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  // Check if date is selected
  const isSelected = (date: Date): boolean => {
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    );
  };

  // Generate calendar days for month view
  const getMonthDays = (): (Date | null)[][] => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: (Date | null)[][] = [];
    let week: (Date | null)[] = [];

    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      week.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      week.push(new Date(year, month, day));
      if (week.length === 7) {
        days.push(week);
        week = [];
      }
    }

    // Add empty cells for remaining days
    while (week.length < 7) {
      week.push(null);
    }
    if (week.length > 0) {
      days.push(week);
    }

    return days;
  };

  // Generate week days for week view
  const getWeekDays = (): Date[] => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); // Monday start
    startOfWeek.setDate(diff);

    const weekDays: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      weekDays.push(date);
    }
    return weekDays;
  };

  // Generate 4 days for 4-days view
  const get4Days = (): Date[] => {
    const startDate = new Date(currentDate);
    const days: Date[] = [];
    for (let i = 0; i < 4; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const viewOptions: { value: ViewMode; label: string }[] = [
    { value: "day", label: "Ngày" },
    { value: "week", label: "Tuần" },
    { value: "month", label: "Tháng" },
    { value: "year", label: "Năm" },
    { value: "schedule", label: "Lịch trình" },
    { value: "4-days", label: "4 ngày" },
  ];

  const handleCreateEvent = () => {
    // Navigate to create event page or open modal
    console.log("Create event");
  };

  const handleCalendarToggle = (id: string) => {
    setCalendars((prev) =>
      prev.map((cal) => (cal.id === id ? { ...cal, visible: !cal.visible } : cal))
    );
  };

  const monthDays = getMonthDays();
  const weekDays = getWeekDays();
  const fourDays = get4Days();
  const weekDayNames = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

  return (
    <div className="google-calendar-wrapper">
      {/* Sidebar */}
      <CalendarSidebar
        currentDate={selectedDate}
        onDateSelect={(date) => {
          setSelectedDate(date);
          setCurrentDate(date);
        }}
        onCreateEvent={handleCreateEvent}
        onGoToToday={goToToday}
        calendars={calendars}
        onCalendarToggle={handleCalendarToggle}
        onSearchChange={setSearchQuery}
      />

      {/* Main Content */}
      <div className="calendar-main-content">
        {/* Header */}
        <div className="calendar-header">
          <div className="calendar-header-left">
            {/* Month/Year Title */}
            <h2 className="calendar-title">{getMonthYear()}</h2>

            {/* Navigation */}
            <div className="calendar-nav">
              <button className="nav-btn" onClick={goToPrevious}>
                <ChevronLeft size={20} />
              </button>
              <button className="nav-btn" onClick={goToNext}>
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          <div className="calendar-header-right">
            {/* View Dropdown */}
            <div className="view-dropdown-wrapper" ref={viewDropdownRef}>
              <button
                className="view-dropdown-btn"
                onClick={() => setShowViewDropdown(!showViewDropdown)}
              >
                {viewOptions.find((opt) => opt.value === view)?.label || "Tháng"}
                <ChevronDown size={16} />
              </button>
              {showViewDropdown && (
                <div className="view-dropdown-menu">
                  {viewOptions.map((option) => (
                    <button
                      key={option.value}
                      className={`view-dropdown-item ${view === option.value ? "active" : ""}`}
                      onClick={() => {
                        setView(option.value);
                        setShowViewDropdown(false);
                      }}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Calendar Body */}
        <div className="calendar-body">
          {/* Month View */}
          {view === "month" && (
            <div className="month-view">
              <div className="week-header">
                {weekDayNames.map((day, idx) => (
                  <div key={idx} className={`week-day-header ${idx >= 5 ? "weekend" : ""}`}>
                    {day}
                  </div>
                ))}
              </div>

              <div className="calendar-grid">
                {monthDays.map((week, weekIdx) => (
                  <div key={weekIdx} className="calendar-week">
                    {week.map((date, dayIdx) => {
                      if (!date) {
                        return <div key={dayIdx} className="calendar-day empty"></div>;
                      }

                      const dayEvents = getEventsForDate(date);
                      const isTodayDate = isToday(date);
                      const isSelectedDate = isSelected(date);

                      return (
                        <div
                          key={dayIdx}
                          className={`calendar-day ${isTodayDate ? "today" : ""} ${isSelectedDate ? "selected" : ""} ${date.getDay() >= 5 ? "weekend" : ""}`}
                          onClick={() => setSelectedDate(date)}
                        >
                          <div className="day-number">{date.getDate()}</div>
                          <div className="day-events">
                            {dayEvents.slice(0, 3).map((event) => (
                              <div
                                key={event.id}
                                className="event-pill"
                                style={{ backgroundColor: event.color || "#9333ea" }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEventClick(event);
                                }}
                                title={`${event.time} - ${event.title}`}
                              >
                                <span className="event-time">{event.time}</span>
                                <span className="event-title">{event.title}</span>
                              </div>
                            ))}
                            {dayEvents.length > 3 && (
                              <div className="more-events">
                                +{dayEvents.length - 3} sự kiện khác
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Week View */}
          {view === "week" && (
            <div className="week-view">
              <div className="week-header">
                {weekDays.map((date, idx) => {
                  const dayEvents = getEventsForDate(date);
                  const isTodayDate = isToday(date);
                  const isSelectedDate = isSelected(date);

                  return (
                    <div
                      key={idx}
                      className={`week-day-column ${isTodayDate ? "today" : ""} ${isSelectedDate ? "selected" : ""} ${date.getDay() >= 5 ? "weekend" : ""}`}
                      onClick={() => setSelectedDate(date)}
                    >
                      <div className="week-day-header">
                        <div className="day-name">
                          {weekDayNames[date.getDay()]}
                        </div>
                        <div className={`day-number ${isTodayDate ? "today" : ""}`}>
                          {date.getDate()}
                        </div>
                      </div>
                      <div className="week-day-events">
                        {dayEvents.map((event) => (
                          <div
                            key={event.id}
                            className="week-event-item"
                            style={{ borderLeftColor: event.color || "#9333ea" }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEventClick(event);
                            }}
                          >
                            <div className="event-time">{event.time}</div>
                            <div className="event-title">{event.title}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Day View */}
          {view === "day" && (
            <div className="day-view">
              <div className="day-view-header">
                <h3>
                  {selectedDate.toLocaleDateString("vi-VN", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </h3>
              </div>
              <div className="day-view-timeline">
                {Array.from({ length: 24 }).map((_, hour) => (
                  <div key={hour} className="time-slot">
                    <div className="time-label">{hour.toString().padStart(2, "0")}:00</div>
                    <div className="time-line"></div>
                  </div>
                ))}
                <div className="day-events-overlay">
                  {getEventsForDate(selectedDate).map((event) => (
                    <div
                      key={event.id}
                      className="day-event-block"
                      style={{ backgroundColor: event.color || "#1A73E8" }}
                      onClick={() => onEventClick(event)}
                    >
                      <div className="event-time">{event.time}</div>
                      <div className="event-title">{event.title}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4 Days View */}
          {view === "4-days" && (
            <div className="four-days-view">
              <div className="week-header">
                {fourDays.map((date, idx) => {
                  const dayEvents = getEventsForDate(date);
                  const isTodayDate = isToday(date);
                  const isSelectedDate = isSelected(date);

                  return (
                    <div
                      key={idx}
                      className={`week-day-column ${isTodayDate ? "today" : ""} ${isSelectedDate ? "selected" : ""} ${date.getDay() >= 5 ? "weekend" : ""}`}
                      onClick={() => setSelectedDate(date)}
                    >
                      <div className="week-day-header">
                        <div className="day-name">
                          {weekDayNames[date.getDay()]}
                        </div>
                        <div className={`day-number ${isTodayDate ? "today" : ""}`}>
                          {date.getDate()}
                        </div>
                      </div>
                      <div className="week-day-events">
                        {dayEvents.map((event) => (
                          <div
                            key={event.id}
                            className="week-event-item"
                            style={{ borderLeftColor: event.color || "#9333ea" }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onEventClick(event);
                            }}
                          >
                            <div className="event-time">{event.time}</div>
                            <div className="event-title">{event.title}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Schedule View */}
          {view === "schedule" && (
            <div className="schedule-view">
              <div className="schedule-list">
                {events.map((event) => {
                  const eventDate = parseEventDate(event.date);
                  if (!eventDate) return null;

                  return (
                    <div
                      key={event.id}
                      className="schedule-item"
                      onClick={() => onEventClick(event)}
                    >
                      <div className="schedule-date">
                        {eventDate.toLocaleDateString("vi-VN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </div>
                      <div className="schedule-content">
                        <div className="schedule-time">{event.time}</div>
                        <div className="schedule-title">{event.title}</div>
                        {event.location && (
                          <div className="schedule-location">
                            <MapPin size={14} />
                            {event.location}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Year View - Simplified */}
          {view === "year" && (
            <div className="year-view">
              <div className="year-grid">
                {Array.from({ length: 12 }).map((_, monthIdx) => {
                  const monthDate = new Date(currentDate.getFullYear(), monthIdx, 1);
                  return (
                    <div key={monthIdx} className="year-month">
                      <div className="year-month-header">
                        {monthDate.toLocaleDateString("vi-VN", { month: "long" })}
                      </div>
                      <div className="year-month-calendar">
                        {/* Simplified month calendar */}
                        <div className="year-week-header">
                          {weekDayNames.map((day) => (
                            <div key={day} className="year-weekday">{day}</div>
                          ))}
                        </div>
                        {/* Days would go here - simplified for now */}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventCalendar;
