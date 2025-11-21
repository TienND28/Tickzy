import React, { useState } from "react";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import "./CalendarSidebar.scss";

interface Calendar {
  id: string;
  name: string;
  color: string;
  visible: boolean;
}

interface CalendarSidebarProps {
  currentDate: Date;
  onDateSelect: (date: Date) => void;
  onCreateEvent: () => void;
  onGoToToday: () => void;
  calendars: Calendar[];
  onCalendarToggle: (id: string) => void;
  onSearchChange: (query: string) => void;
}

const CalendarSidebar: React.FC<CalendarSidebarProps> = ({
  currentDate,
  onDateSelect,
  onCreateEvent,
  onGoToToday,
  calendars,
  onCalendarToggle,
  onSearchChange,
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    onSearchChange(query);
  };

  // Mini calendar logic
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  const monthNames = [
    "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
    "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
  ];

  const weekDays = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

  const isToday = (day: number): boolean => {
    const today = new Date();
    return (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    );
  };

  const isSelected = (day: number): boolean => {
    return (
      day === currentDate.getDate() &&
      month === currentDate.getMonth() &&
      year === currentDate.getFullYear()
    );
  };

  const handleDayClick = (day: number) => {
    const newDate = new Date(year, month, day);
    onDateSelect(newDate);
  };

  const handlePrevMonth = () => {
    const newDate = new Date(year, month - 1, 1);
    onDateSelect(newDate);
  };

  const handleNextMonth = () => {
    const newDate = new Date(year, month + 1, 1);
    onDateSelect(newDate);
  };


  return (
    <div className="calendar-sidebar">
      {/* Search */}
      <div className="sidebar-search-section">
        <div className="sidebar-search-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Tìm kiếm "
            className="sidebar-search-input"
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {/* Mini Calendar */}
      <div className="sidebar-section">
        <div className="mini-calendar">
          <div className="mini-calendar-header">
            <button className="mini-calendar-nav" onClick={handlePrevMonth}>
              <ChevronUp size={14} />
            </button>
            <div className="mini-calendar-month-year">
              {monthNames[month]} {year}
            </div>
            <button className="mini-calendar-nav" onClick={handleNextMonth}>
              <ChevronDown size={14} />
            </button>
          </div>
          <div className="mini-calendar-weekdays">
            {weekDays.map((day, idx) => (
              <div key={idx} className="mini-calendar-weekday">
                {day}
              </div>
            ))}
          </div>
          <div className="mini-calendar-days">
            {Array.from({ length: startingDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="mini-calendar-day empty"></div>
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              return (
                <button
                  key={day}
                  className={`mini-calendar-day ${isToday(day) ? "today" : ""} ${isSelected(day) ? "selected" : ""}`}
                  onClick={() => handleDayClick(day)}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Today Button */}
      <button className="sidebar-today-btn" onClick={onGoToToday}>
        Hôm nay
      </button>
    </div>
  );
};

export default CalendarSidebar;

