import React, { useState, useEffect, useRef, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { 
  Calendar, 
  Image as ImageIcon, 
  MapPin, 
  Ticket, 
  Building2,
  ChevronRight,
  ChevronLeft,
  Check,
  X,
  Upload,
  Plus,
  Trash2,
  Edit,
  Clock,
  LayoutDashboard,
  LogOut,
  ChevronDown,
  ChevronUp,
  ChevronsLeft,
  ChevronsRight,
  Star,
  Move,
  Type,
  Bold,
  Italic,
  Underline,
  List,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Copy,
  FileText,
  Folder,
  Eye,
  Undo,
  Redo,
  Strikethrough,
  AlignJustify,
  Indent,
  Outdent,
  Video,
  Code,
  CreditCard,
  Mail,
  MoreVertical
} from 'lucide-react';
import { useAppSelector } from '../../hooks/reduxHooks';
import { getEventTypes, EventType } from '../../services/eventTypesService';
import { getAllVenues, Venue } from '../../services/venueService';
import { createOrganizerEvent, updateOrganizerEvent, getEventById } from '../../services/eventService';
import locationService, { Province, District, Ward } from '../../services/locationService';
import GoogleMap from '../../components/common/GoogleMap';
import './CreateEventForm.scss';

interface TicketType {
  id?: string;
  name: string;
  price: number | string;
  quantity: number | string;
  minOrderQuantity?: number | string; // Số vé tối thiểu trong một đơn hàng
  maxOrderQuantity?: number | string; // Số vé tối đa trong một đơn hàng
  description?: string;
  image?: File | string | null;
  isFree?: boolean;
  saleStartTime?: string; // Thời gian bắt đầu bán vé
  saleEndTime?: string; // Thời gian kết thúc bán vé
}

// DateTimePicker Component
interface DateTimePickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  error?: string;
  minDate?: Date;
  maxDate?: Date;
  allowPastDates?: boolean; // Allow selecting dates in the past
}

const DateTimePicker: React.FC<DateTimePickerProps> = ({ value, onChange, label, error, minDate, maxDate, allowPastDates = false }) => {
  const [showPicker, setShowPicker] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState({ hour: 0, minute: 0 });
  const pickerRef = useRef<HTMLDivElement>(null);
  const portalPickerRef = useRef<HTMLDivElement>(null); // Ref for portal element
  const inputRef = useRef<HTMLInputElement>(null);
  const hourColumnRef = useRef<HTMLDivElement>(null);
  const minuteColumnRef = useRef<HTMLDivElement>(null);
  const [pickerPosition, setPickerPosition] = useState({ top: 0, left: 0 });

  // Parse value to get selected date (handle YYYY-MM-DDTHH:mm format)
  const selectedDate = value ? (() => {
    try {
      // Parse YYYY-MM-DDTHH:mm format directly to avoid timezone issues
      if (value.includes('T')) {
        const [datePart, timePart] = value.split('T');
        const [year, month, day] = datePart.split('-').map(Number);
        const [hour = 0, minute = 0] = (timePart || '').split(':').map(Number);
        return new Date(year, month - 1, day, hour, minute);
      }
      // Fallback to standard Date parsing
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date;
    } catch {
      return null;
    }
  })() : null;

  const displayValue = selectedDate 
    ? `${String(selectedDate.getDate()).padStart(2, '0')}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${selectedDate.getFullYear()} ${String(selectedDate.getHours()).padStart(2, '0')}:${String(selectedDate.getMinutes()).padStart(2, '0')}`
    : '';

  useEffect(() => {
    if (selectedDate) {
      const hour = selectedDate.getHours();
      const minute = selectedDate.getMinutes();
      setSelectedTime({ hour, minute });
      setCurrentMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
    } else {
      // Initialize with current time if no date selected
      const now = new Date();
      const hour = now.getHours();
      const minute = now.getMinutes();
      setSelectedTime({ hour, minute });
      setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    }
  }, [value]);

  // Auto-scroll to selected time when picker opens or time changes
  useEffect(() => {
    if (showPicker) {
      // Use setTimeout to ensure DOM is fully rendered
      setTimeout(() => {
        // Scroll to selected hour
        if (hourColumnRef.current) {
          const selectedHourElement = hourColumnRef.current.querySelector(`[data-hour="${selectedTime.hour}"]`) as HTMLElement;
          if (selectedHourElement) {
            selectedHourElement.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
        }
        
        // Scroll to selected minute
        if (minuteColumnRef.current) {
          const selectedMinuteElement = minuteColumnRef.current.querySelector(`[data-minute="${selectedTime.minute}"]`) as HTMLElement;
          if (selectedMinuteElement) {
            selectedMinuteElement.scrollIntoView({ block: 'center', behavior: 'smooth' });
          }
        }
      }, 100);
    }
  }, [showPicker, selectedTime]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsidePicker = portalPickerRef.current?.contains(target) || pickerRef.current?.contains(target);
      const isClickOnInput = inputRef.current?.contains(target);
      
      if (!isClickInsidePicker && !isClickOnInput) {
        setShowPicker(false);
      }
    };
    
    if (showPicker) {
      // Use a small delay to ensure portal is mounted
      setTimeout(() => {
    document.addEventListener('mousedown', handleClickOutside);
      }, 0);
    return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showPicker]);

  useEffect(() => {
    const updatePickerPosition = () => {
      if (showPicker && inputRef.current) {
        const rect = inputRef.current.getBoundingClientRect();
        const pickerHeight = 400; // Approximate height of picker
        const viewportHeight = window.innerHeight;
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;
        
        let top: number;
        let left: number;
        
        // Calculate left position
        left = rect.left;
        
        // Always show picker below the input with enough spacing to avoid overlap
        // Add extra space (16px) to ensure input doesn't cover picker
        top = rect.bottom + 16;
        
        // If there's not enough space below, show above the input
        if (spaceBelow < pickerHeight + 16 && spaceAbove > spaceBelow) {
          top = rect.top - pickerHeight - 16;
        }
        
        // Ensure picker doesn't go off screen
        if (top < 8) top = 8;
        if (left < 8) left = 8;
        if (left + 400 > window.innerWidth) {
          left = window.innerWidth - 400 - 8;
        }
        
        // Ensure picker bottom doesn't go off screen
        const actualPickerHeight = portalPickerRef.current?.offsetHeight || pickerRef.current?.offsetHeight || pickerHeight;
        if (top + actualPickerHeight > viewportHeight - 8) {
          top = viewportHeight - actualPickerHeight - 8;
          // If still not enough space, show above input
          if (top < rect.top - actualPickerHeight - 16) {
            top = rect.top - actualPickerHeight - 16;
          }
        }
        
        setPickerPosition({
          top,
          left
        });
      }
    };

    if (showPicker) {
      updatePickerPosition();
      window.addEventListener('scroll', updatePickerPosition, true);
      window.addEventListener('resize', updatePickerPosition);
    }

    return () => {
      window.removeEventListener('scroll', updatePickerPosition, true);
      window.removeEventListener('resize', updatePickerPosition);
    };
  }, [showPicker]);

  const getDaysInMonth = (date: Date) => {
    // Build a full 6x7 grid like common date pickers, including
    // trailing/leading days from adjacent months. Those will be styled
    // via the .other-month class.
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const startingDayOfWeek = firstDay.getDay(); // 0 = Sunday
    const days: Date[] = [] as Date[];

    // Add previous month days to align the first row
    for (let i = startingDayOfWeek; i > 0; i--) {
      days.push(new Date(year, month, 1 - i));
    }

    // Add current month days
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }

    // Add next month days to fill up to 42 cells (6 weeks)
    let nextDay = 1;
    while (days.length < 42) {
      days.push(new Date(year, month + 1, nextDay++));
    }

    return days;
  };

  const handleDateSelect = (date: Date) => {
    // Check if date is disabled (only check the day, not time)
    if (isDateDisabled(date)) {
      return;
    }
    
    const newDate = new Date(date);
    
    // When selecting a date, always reset time to 00h00p
    let hour = 0;
    let minute = 0;
    
    newDate.setHours(hour);
    newDate.setMinutes(minute);
    newDate.setSeconds(0);
    newDate.setMilliseconds(0);
    
    // Check if the resulting date/time is disabled (due to minDate/maxDate constraints)
    if (isDisabled(newDate)) {
      // If the date is valid but time 00h00p makes it disabled, adjust to valid time
      const today = new Date();
      if (minDate) {
        const minDateTime = minDate.getTime();
        if (newDate.getTime() < minDateTime) {
          // Use minDate time if it's later
          newDate.setTime(minDateTime);
          hour = minDate.getHours();
          minute = minDate.getMinutes();
        }
      } else {
        // Check if time is in the past for today
        const dateOnly = new Date(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        if (dateOnly.getTime() === todayOnly.getTime()) {
          // If today, use current time to avoid past time
          hour = today.getHours();
          minute = today.getMinutes();
          newDate.setHours(hour);
          newDate.setMinutes(minute);
        }
      }
    }
    
    // Update selectedTime state to reflect the time we're using
    setSelectedTime({ hour, minute });
    
    // Format as YYYY-MM-DDTHH:mm
    const year = newDate.getFullYear();
    const month = String(newDate.getMonth() + 1).padStart(2, '0');
    const day = String(newDate.getDate()).padStart(2, '0');
    const hours = String(newDate.getHours()).padStart(2, '0');
    const minutes = String(newDate.getMinutes()).padStart(2, '0');
    onChange(`${year}-${month}-${day}T${hours}:${minutes}`);
  };

  const handleTimeSelect = (hour: number, minute: number) => {
    // Create test date to check if this time is valid
    // Use selectedDate if available, otherwise use today's date
    const baseDate = selectedDate ? new Date(selectedDate) : new Date();
    const testDate = new Date(baseDate);
    testDate.setHours(hour);
    testDate.setMinutes(minute);
    testDate.setSeconds(0);
    testDate.setMilliseconds(0);
    
    // Check if this time is disabled
    if (isDisabled(testDate)) {
      // If selecting hour and current minute is invalid, try to find a valid minute
      if (hour !== selectedTime.hour) {
        const availableMinutes = getAvailableMinutes(hour);
        if (availableMinutes.length > 0) {
          const validMinute = availableMinutes[0];
          testDate.setMinutes(validMinute);
          if (!isDisabled(testDate)) {
            const newTime = { hour, minute: validMinute };
            setSelectedTime(newTime);
            
            const year = testDate.getFullYear();
            const month = String(testDate.getMonth() + 1).padStart(2, '0');
            const day = String(testDate.getDate()).padStart(2, '0');
            const hours = String(testDate.getHours()).padStart(2, '0');
            const minutes = String(testDate.getMinutes()).padStart(2, '0');
            onChange(`${year}-${month}-${day}T${hours}:${minutes}`);
            return;
          }
        }
      }
      return; // Don't allow selecting disabled time
    }
    
    // Update selectedTime state
    const newTime = { hour, minute };
    setSelectedTime(newTime);
    
    // Always update the date with new time
    // Format as YYYY-MM-DDTHH:mm
    const year = testDate.getFullYear();
    const month = String(testDate.getMonth() + 1).padStart(2, '0');
    const day = String(testDate.getDate()).padStart(2, '0');
    const hours = String(testDate.getHours()).padStart(2, '0');
    const minutes = String(testDate.getMinutes()).padStart(2, '0');
    onChange(`${year}-${month}-${day}T${hours}:${minutes}`);
  };

  const handleNow = () => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    const hour = now.getHours();
    const minute = now.getMinutes();
    setSelectedTime({ hour, minute });
    
    // Format as YYYY-MM-DDTHH:mm
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(hour).padStart(2, '0');
    const minutes = String(minute).padStart(2, '0');
    onChange(`${year}-${month}-${day}T${hours}:${minutes}`);
  };

  const handleOk = () => {
    setShowPicker(false);
  };



  const days = getDaysInMonth(currentMonth);
  const today = new Date();
  const isToday = (date: Date | null) => {
    if (!date) return false;
    return date.toDateString() === today.toDateString();
  };
  const isSelected = (date: Date | null) => {
    if (!date || !selectedDate) return false;
    // Compare date, month, and year only (ignore time)
    return date.getDate() === selectedDate.getDate() &&
           date.getMonth() === selectedDate.getMonth() &&
           date.getFullYear() === selectedDate.getFullYear();
  };
  const isPastDate = (date: Date | null) => {
    if (!date) return false;
    if (allowPastDates) return false; // Don't mark as past if past dates are allowed
    
    const today = new Date();
    const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    // Check if date is before today
    return dateOnly < todayOnly;
  };
  // Check if a date (day only) is disabled - used for calendar day selection
  const isDateDisabled = (date: Date | null) => {
    if (!date) return false;
    
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    // Check minDate - only compare dates, not time
    if (minDate) {
      const minDateOnly = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate());
      if (dateOnly < minDateOnly) {
        return true;
      }
    } else if (!allowPastDates) {
      // If no minDate and allowPastDates is false, disable dates in the past
      const today = new Date();
      const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      if (dateOnly < todayOnly) {
        return true;
      }
    }
    
    // Check maxDate - only compare dates, not time
    if (maxDate) {
      const maxDateOnly = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate());
      if (dateOnly > maxDateOnly) {
        return true;
      }
    }
    
    return false;
  };

  // Check if a specific date/time is disabled - used for time validation
  const isDisabled = (date: Date | null) => {
    if (!date) return false;
    
    // Check minDate - compare both date and time
    if (minDate) {
      const dateTime = date.getTime();
      const minDateTime = minDate.getTime();
      if (dateTime < minDateTime) {
        return true;
      }
    } else if (!allowPastDates) {
      // If no minDate and allowPastDates is false, disable dates in the past
      const today = new Date();
      const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      
      // Disable dates in the past (before today), but allow today
      if (dateOnly < todayOnly) {
        return true;
      }
      
      // For today, check if time is in the past
      if (dateOnly.getTime() === todayOnly.getTime()) {
        const dateTime = date.getTime();
        const todayTime = today.getTime();
        if (dateTime < todayTime) {
          return true;
        }
      }
    }
    
    // Check maxDate - compare both date and time
    if (maxDate) {
      const dateTime = date.getTime();
      const maxDateTime = maxDate.getTime();
      if (dateTime > maxDateTime) {
        return true;
      }
    }
    
    return false;
  };

  // Filter hours and minutes based on minDate and maxDate if selectedDate exists
  const getAvailableHours = () => {
    const allHours = Array.from({ length: 24 }, (_, i) => i);
    const baseDate = selectedDate || new Date();
    
    // If no minDate/maxDate and allowPastDates is true, return all hours
    if (!minDate && !maxDate && allowPastDates) return allHours;
    
    return allHours.filter(hour => {
      const testDate = new Date(baseDate);
      testDate.setHours(hour);
      testDate.setMinutes(selectedTime.minute);
      
      // If no minDate/maxDate but allowPastDates is false, check if time is in the past for today
      if (!minDate && !maxDate && !allowPastDates) {
        const today = new Date();
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const testDateOnly = new Date(testDate.getFullYear(), testDate.getMonth(), testDate.getDate());
        
        // If it's today, disable past times
        if (testDateOnly.getTime() === todayOnly.getTime()) {
          const testTime = testDate.getHours() * 60 + testDate.getMinutes();
          const todayTime = today.getHours() * 60 + today.getMinutes();
          if (testTime < todayTime) return false;
        }
      }
      
      return !isDisabled(testDate);
    });
  };

  const getAvailableMinutes = (hour: number) => {
    const allMinutes = Array.from({ length: 60 }, (_, i) => i);
    const baseDate = selectedDate || new Date();
    
    // If no minDate/maxDate and allowPastDates is true, return all minutes
    if (!minDate && !maxDate && allowPastDates) return allMinutes;
    
    return allMinutes.filter(minute => {
      const testDate = new Date(baseDate);
      testDate.setHours(hour);
      testDate.setMinutes(minute);
      
      // If no minDate/maxDate but allowPastDates is false, check if time is in the past for today
      if (!minDate && !maxDate && !allowPastDates) {
        const today = new Date();
        const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const testDateOnly = new Date(testDate.getFullYear(), testDate.getMonth(), testDate.getDate());
        
        // If it's today, disable past times
        if (testDateOnly.getTime() === todayOnly.getTime()) {
          const testTime = testDate.getHours() * 60 + testDate.getMinutes();
          const todayTime = today.getHours() * 60 + today.getMinutes();
          if (testTime < todayTime) return false;
        }
      }
      
      return !isDisabled(testDate);
    });
  };

  const hours = getAvailableHours();
  const minutes = getAvailableMinutes(selectedTime.hour);

  const labelParts = label.split('*');
  const hasRequired = labelParts.length > 1;
  const labelText = labelParts[0].trim();

  return (
    <div className="date-time-field">
      <label className="form-label">
        {labelText}
        {hasRequired && <span className="required">*</span>}
      </label>
      <div className="date-input-wrapper" ref={pickerRef}>
        <input
          ref={inputRef}
          type="text"
          className={`form-input date-input ${showPicker ? 'focused' : ''}`}
          value={displayValue}
          readOnly
          onClick={() => setShowPicker(!showPicker)}
          placeholder="Select date"
        />
        {displayValue && (
          <X 
            className="clear-icon" 
            size={16}
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
              setShowPicker(false);
            }}
          />
        )}
        <Calendar 
          className="calendar-icon-inside" 
          onClick={() => setShowPicker(!showPicker)}
        />
        {showPicker && typeof document !== 'undefined' && document.body && ReactDOM.createPortal(
          <div 
            ref={portalPickerRef}
            className="date-time-picker"
            style={{
              position: 'fixed',
              top: `${pickerPosition.top}px`,
              left: `${pickerPosition.left}px`,
              zIndex: 99999,
              pointerEvents: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="picker-content-wrapper">
              <div className="calendar-container">
                <div className="calendar-header">
                    <button
                      type="button"
                    className="nav-btn-simple"
                      onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                      aria-label="Prev month"
                    >
                    <ChevronLeft size={18} />
                    </button>
                  <div className="month-year">
                    {currentMonth.toLocaleString(undefined, { month: 'short' })} {currentMonth.getFullYear()}
                  </div>
                    <button
                      type="button"
                    className="nav-btn-simple"
                      onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                      aria-label="Next month"
                    >
                    <ChevronRight size={18} />
                    </button>
                </div>
                <div className="calendar-grid">
                  <div className="calendar-weekdays">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
                      <div key={day} className="weekday">{day}</div>
                    ))}
                  </div>
                  <div className="calendar-days">
                    {days.map((date, index) => {
                      // Mark cells that are not in the current month
                      const isOtherMonth = date && (date.getMonth() !== currentMonth.getMonth());
                      return (
                        <div
                          key={index}
                          className={`calendar-day ${isOtherMonth ? 'other-month' : ''} ${isToday(date) ? 'today' : ''} ${isSelected(date) ? 'selected' : ''} ${isDateDisabled(date) ? 'disabled' : ''} ${isPastDate(date) ? 'past-date' : ''}`}
                          onClick={() => !isDateDisabled(date) && handleDateSelect(date)}
                        >
                          {date ? date.getDate() : ''}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="time-picker-container">
                <div className="time-column scrollable" ref={hourColumnRef}>
                  {hours.map(hour => (
                    <div
                      key={hour}
                      data-hour={hour}
                      className={`time-item ${selectedTime.hour === hour ? 'selected' : ''}`}
                      onClick={() => handleTimeSelect(hour, selectedTime.minute)}
                    >
                      {String(hour).padStart(2, '0')}
                    </div>
                  ))}
                </div>
                <div className="time-column scrollable" ref={minuteColumnRef}>
                  {minutes.map(minute => (
                    <div
                      key={minute}
                      data-minute={minute}
                      className={`time-item ${selectedTime.minute === minute ? 'selected' : ''}`}
                      onClick={() => handleTimeSelect(selectedTime.hour, minute)}
                    >
                      {String(minute).padStart(2, '0')}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="picker-footer">
              <button type="button" className="now-btn" onClick={handleNow}>
                Now
              </button>
              <button type="button" className="ok-btn" onClick={handleOk}>
                OK
              </button>
            </div>
          </div>,
          document.body
        )}
      </div>
      {error && <span className="error-message">{error}</span>}
    </div>
  );
};

// Rich Text Editor Component
interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange }) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [charCount, setCharCount] = useState(0);
  const [isEmpty, setIsEmpty] = useState(true);

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    updateContent();
  };

  const updateContent = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      const text = editorRef.current.innerText || '';
      setCharCount(text.length);
      setIsEmpty(text.trim().length === 0);
      onChange(html);
    }
  };

  // Initialize editor with placeholder if empty
  useEffect(() => {
    if (editorRef.current && !value) {
      const text = editorRef.current.innerText || '';
      if (text.trim().length === 0) {
        editorRef.current.innerHTML = placeholderHtml;
        editorRef.current.classList.add('editor-placeholder');
        setIsEmpty(true);
        setCharCount(0);
      }
    }
  }, []);

  useEffect(() => {
    if (editorRef.current) {
      const currentHtml = editorRef.current.innerHTML;
      const currentText = editorRef.current.innerText || '';
      
      if (value && value !== currentHtml) {
        editorRef.current.innerHTML = value;
        const newText = editorRef.current.innerText || '';
        setCharCount(newText.length);
        setIsEmpty(newText.trim().length === 0);
        if (newText.trim().length > 0) {
          editorRef.current.classList.remove('editor-placeholder');
        }
      } else if (!value && currentText.trim().length === 0 && !editorRef.current.classList.contains('editor-placeholder')) {
        // Show placeholder if empty
        setIsEmpty(true);
        editorRef.current.innerHTML = placeholderHtml;
        editorRef.current.classList.add('editor-placeholder');
        setCharCount(0);
      }
    }
  }, [value]);

  const handleFocus = () => {
    if (editorRef.current && isEmpty && !value) {
      editorRef.current.innerHTML = '';
      editorRef.current.classList.remove('editor-placeholder');
    }
  };

  const handleBlur = () => {
    if (editorRef.current) {
      const text = editorRef.current.innerText || '';
      if (text.trim().length === 0) {
        setIsEmpty(true);
        editorRef.current.classList.add('editor-placeholder');
      }
    }
  };

  const placeholderHtml = `
    <div style="color: #999; font-style: italic;">
      <p><strong>Giới thiệu sự kiện:</strong></p>
      <p>[Tóm tắt ngắn gọn về sự kiện: Nội dung chính của sự kiện, điểm đặc sắc nhất và lý do khiến người tham gia không nên bỏ lỡ]</p>
      <p><br></p>
      <p><strong>Chi tiết sự kiện:</strong></p>
      <ul>
        <li>Chương trình chính: [Liệt kê những hoạt động nổi bật trong sự kiện: các phần trình diễn, khách mời đặc biệt, lịch trình các tiết mục cụ thể nếu có.]</li>
        <li>Khách mời: [Thông tin về các khách mời đặc biệt, nghệ sĩ, diễn giả sẽ tham gia sự kiện. Có thể bao gồm phần mô tả ngắn gọn về họ và những gì họ sẽ mang lại cho sự kiện.]</li>
        <li>Trải nghiệm đặc biệt: [Nếu có các hoạt động đặc biệt khác như workshop, khu trải nghiệm, photo booth, khu vực check-in hay các phần quà ưu đãi dành riêng cho người tham dự.]</li>
      </ul>
      <p><br></p>
      <p><strong>Điều khoản và điều kiện:</strong></p>
      <ul>
        <li>[TnC] sự kiện</li>
        <li>Lưu ý về điều khoản trẻ em</li>
        <li>Lưu ý về điều khoản VAT</li>
      </ul>
    </div>
  `;

  return (
    <div className="rich-text-editor">
      <div className="editor-toolbar">
        <button type="button" className="toolbar-btn" onClick={() => execCommand('undo')} title="Undo">
          <Undo size={16} />
        </button>
        <button type="button" className="toolbar-btn" onClick={() => execCommand('redo')} title="Redo">
          <Redo size={16} />
        </button>
        <div className="toolbar-divider" />
        <select 
          className="toolbar-select" 
          onChange={(e) => execCommand('formatBlock', e.target.value)}
          defaultValue="p"
        >
          <option value="p">Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>
        <select 
          className="toolbar-select" 
          onChange={(e) => execCommand('fontSize', e.target.value)}
          defaultValue="3"
        >
          <option value="1">10px</option>
          <option value="2">12px</option>
          <option value="3">14px</option>
          <option value="4">16px</option>
          <option value="5">18px</option>
          <option value="6">20px</option>
          <option value="7">24px</option>
        </select>
        <div className="toolbar-divider" />
        <button type="button" className="toolbar-btn" onClick={() => execCommand('bold')} title="Bold">
          <Bold size={16} />
        </button>
        <button type="button" className="toolbar-btn" onClick={() => execCommand('italic')} title="Italic">
          <Italic size={16} />
        </button>
        <button type="button" className="toolbar-btn" onClick={() => execCommand('underline')} title="Underline">
          <Underline size={16} />
        </button>
        <div className="toolbar-divider" />
        <div className="color-picker-wrapper">
          <button type="button" className="toolbar-btn color-btn" title="Text Color">
            <Type size={16} />
          </button>
          <input
            type="color"
            className="color-input"
            onChange={(e) => execCommand('foreColor', e.target.value)}
            title="Text Color"
          />
        </div>
        <div className="toolbar-divider" />
        <button type="button" className="toolbar-btn" onClick={() => execCommand('justifyLeft')} title="Align Left">
          <AlignLeft size={16} />
        </button>
        <button type="button" className="toolbar-btn" onClick={() => execCommand('justifyCenter')} title="Align Center">
          <AlignCenter size={16} />
        </button>
        <button type="button" className="toolbar-btn" onClick={() => execCommand('justifyRight')} title="Align Right">
          <AlignRight size={16} />
        </button>
        <button type="button" className="toolbar-btn" onClick={() => execCommand('justifyFull')} title="Justify">
          <AlignJustify size={16} />
        </button>
        <div className="toolbar-divider" />
        <button type="button" className="toolbar-btn" onClick={() => execCommand('insertUnorderedList')} title="Bullet List">
          <List size={16} />
        </button>
        <button type="button" className="toolbar-btn" onClick={() => execCommand('insertOrderedList')} title="Numbered List">
          <List size={16} />
        </button>
        <div className="toolbar-divider" />
        <button type="button" className="toolbar-btn" onClick={() => {
          const url = prompt('Enter image URL:');
          if (url) execCommand('insertImage', url);
        }} title="Insert Image">
          <ImageIcon size={16} />
        </button>
        <button type="button" className="toolbar-btn" onClick={() => {
          const url = prompt('Enter video URL:');
          if (url) {
            const video = `<iframe src="${url}" width="560" height="315"></iframe>`;
            execCommand('insertHTML', video);
          }
        }} title="Insert Video">
          <Video size={16} />
        </button>
        <button type="button" className="toolbar-btn" onClick={() => {
          const code = prompt('Enter code:');
          if (code) execCommand('insertHTML', `<code>${code}</code>`);
        }} title="Insert Code">
          <Code size={16} />
        </button>
      </div>
      <div
        ref={editorRef}
        className={`editor-content ${isEmpty && !value ? 'editor-placeholder' : ''}`}
        contentEditable
        onInput={updateContent}
        onFocus={handleFocus}
        onBlur={handleBlur}
        suppressContentEditableWarning
      />
      <div className="editor-footer">
        <span className="char-counter">{charCount} ký tự</span>
      </div>
    </div>
  );
};

// Ticket Modal Component
interface TicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: TicketType | null;
  onSave: (ticket: TicketType) => void;
}

const TicketModal: React.FC<TicketModalProps> = ({ isOpen, onClose, ticket, onSave }) => {
  const [formData, setFormData] = useState<TicketType>({
    name: '',
    price: 0,
    quantity: 10,
    description: '',
    image: null,
    isFree: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [createdTickets, setCreatedTickets] = useState<TicketType[]>([]);
  const [editingCreatedTicketIndex, setEditingCreatedTicketIndex] = useState<number | null>(null);

  useEffect(() => {
    if (ticket) {
      setFormData({ 
        ...ticket,
        quantity: ticket.quantity || 10,
      });
    } else {
      setFormData({
        name: '',
        price: 0,
        quantity: 10,
        description: '',
        image: null,
        isFree: false,
      });
    }
    setErrors({});
    
    // Reset created tickets when modal opens/closes
    if (!isOpen) {
      setCreatedTickets([]);
      setEditingCreatedTicketIndex(null);
    }
  }, [ticket, isOpen]);

  const handleChange = (field: keyof TicketType, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleImageChange = (file: File | null) => {
    handleChange('image', file);
  };

  const handleAddTicket = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Vui lòng nhập tên vé';
    const priceNum = typeof formData.price === 'string' ? parseFloat(formData.price) || 0 : formData.price;
    if (!formData.isFree && priceNum <= 0) newErrors.price = 'Giá vé phải lớn hơn 0';
    const quantityNum = typeof formData.quantity === 'string' ? parseInt(String(formData.quantity), 10) || 0 : formData.quantity;
    if (quantityNum <= 0) newErrors.quantity = 'Số lượng phải lớn hơn 0';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // If editing a created ticket, update it instead of adding new
    if (editingCreatedTicketIndex !== null) {
      const updatedTicket = { ...formData, id: createdTickets[editingCreatedTicketIndex].id || Date.now().toString() };
      setCreatedTickets(prev => prev.map((t, i) => i === editingCreatedTicketIndex ? updatedTicket : t));
      setEditingCreatedTicketIndex(null);
    } else {
      // Add ticket to created list
      const newTicket = { ...formData, id: Date.now().toString() };
      setCreatedTickets(prev => [...prev, newTicket]);
    }

    // Reset form
    setFormData({
      name: '',
      price: 0,
      quantity: 10,
      description: '',
      image: null,
      isFree: false,
    });
    setErrors({});
  };

  const handleRemoveCreatedTicket = (index: number) => {
    setCreatedTickets(prev => prev.filter((_, i) => i !== index));
  };

  const handleEditCreatedTicket = (index: number) => {
    const ticketToEdit = createdTickets[index];
    if (ticketToEdit) {
      // Load ticket data into form
      setFormData({
        ...ticketToEdit,
        quantity: ticketToEdit.quantity || 10,
      });
      // Set editing state for created ticket
      setEditingCreatedTicketIndex(index);
      // Scroll to top of modal to show form
      const modalContent = document.querySelector('.ticket-modal .modal-content');
      if (modalContent) {
        modalContent.scrollTop = 0;
      }
    }
  };

  const handleSave = () => {
    // Validate current form data
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Vui lòng nhập tên vé';
    const priceNum = typeof formData.price === 'string' ? parseFloat(formData.price) || 0 : formData.price;
    if (!formData.isFree && priceNum <= 0) newErrors.price = 'Giá vé phải lớn hơn 0';
    const quantityNum = typeof formData.quantity === 'string' ? parseInt(String(formData.quantity), 10) || 0 : formData.quantity;
    if (quantityNum <= 0) newErrors.quantity = 'Số lượng phải lớn hơn 0';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Save current ticket if form is filled
    if (formData.name.trim()) {
      const currentTicket = { ...formData, id: Date.now().toString() };
      onSave(currentTicket);
    }

    // Save all created tickets
    createdTickets.forEach(ticket => {
      onSave(ticket);
    });
    
    // Close modal and reset
    setCreatedTickets([]);
    setFormData({
      name: '',
      price: 0,
      quantity: 10,
      description: '',
      image: null,
      isFree: false,
    });
    setErrors({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="ticket-modal has-compact-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-header-content">
            <Ticket size={24} className="modal-header-icon" />
            <h3>Tạo loại vé mới</h3>
          </div>
          <button type="button" className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-content ticket-modal-compact">
          {/* Tên vé */}
          <div className="form-field">
            <label className="form-label">
              Tên vé <span className="required">*</span>
            </label>
            <div className="input-with-counter">
              <input
                type="text"
                className={`form-input ${errors.name ? 'error' : ''}`}
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Nhập tên vé"
                maxLength={50}
              />
              <span className="char-counter">{formData.name.length}/50</span>
            </div>
            {errors.name && <span className="error-message">{errors.name}</span>}
          </div>

          {/* Giá vé và Tổng số lượng */}
          <div className="form-row ticket-row price-quantity-row">
            <div className="form-field price-field">
              <label className="form-label">
                Giá vé <span className="required">*</span>
              </label>
              <div className="price-input-group">
                <div className="price-input-wrapper">
                  <input
                    type="number"
                    className={`form-input price-input ${errors.price ? 'error' : ''}`}
                    value={formData.price || ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === '') {
                        handleChange('price', '');
                      } else if (value === '0') {
                        handleChange('price', 0);
                      } else {
                        const cleanedValue = value.replace(/^0+(?=\d)/, '');
                        const numValue = parseFloat(cleanedValue);
                        handleChange('price', isNaN(numValue) ? '' : numValue);
                      }
                    }}
                    onBlur={(e) => {
                      const value = e.target.value;
                      if (value === '' || value === '0') {
                        handleChange('price', 0);
                      }
                    }}
                    placeholder="0"
                    disabled={formData.isFree}
                    min="0"
                  />
                  <span className="currency-suffix">VNĐ</span>
                </div>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formData.isFree}
                    onChange={(e) => handleChange('isFree', e.target.checked)}
                  />
                  <span>Miễn phí</span>
                </label>
              </div>
              {errors.price && <span className="error-message">{errors.price}</span>}
            </div>
            <div className="form-field quantity-field">
              <label className="form-label">Số lượng</label>
              <input
                type="number"
                className={`form-input ${errors.quantity ? 'error' : ''}`}
                value={formData.quantity || ''}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === '') {
                    handleChange('quantity', '');
                  } else if (value === '0') {
                    handleChange('quantity', 0);
                  } else {
                    const cleanedValue = value.replace(/^0+(?=\d)/, '');
                    const numValue = parseInt(cleanedValue || '0', 10);
                    handleChange('quantity', isNaN(numValue) ? '' : numValue);
                  }
                }}
                onBlur={(e) => {
                  const value = e.target.value;
                  if (value === '' || value === '0') {
                    handleChange('quantity', 0);
                  }
                }}
                placeholder="10"
                min="0"
              />
              {errors.quantity && <span className="error-message">{errors.quantity}</span>}
            </div>
          </div>

          {/* Thông tin vé và Hình ảnh vé - Side by side */}
          <div className="form-row ticket-row description-image-row">
            <div className="form-field description-field">
              <label className="form-label">Mô tả</label>
              <div className="textarea-with-counter">
                <textarea
                  className={`form-input ${errors.description ? 'error' : ''}`}
                  value={formData.description || ''}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="Nhập mô tả vé"
                  rows={3}
                  maxLength={1000}
                />
                <span className="char-counter">{formData.description?.length || 0}/1000</span>
              </div>
              {errors.description && <span className="error-message">{errors.description}</span>}
            </div>

            <div className="form-field image-field">
              <label className="form-label">Hình ảnh</label>
              <div className="ticket-image-upload">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden-input"
                  id="ticket-image-input"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 1024 * 1024) {
                        alert('Kích thước file không được vượt quá 1MB');
                        return;
                      }
                      handleImageChange(file);
                    }
                  }}
                />
                {formData.image ? (
                  <div className="ticket-image-preview">
                    <img
                      src={formData.image instanceof File ? URL.createObjectURL(formData.image) : formData.image}
                      alt="Ticket preview"
                    />
                    <button
                      type="button"
                      className="remove-image-btn"
                      onClick={() => handleImageChange(null)}
                      title="Xóa ảnh"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <label htmlFor="ticket-image-input" className="ticket-image-placeholder">
                    <Upload size={20} />
                    <span className="upload-text">Thêm ảnh</span>
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Danh sách vé đã tạo */}
          {createdTickets.length > 0 && (
            <div className="created-tickets-list">
              <div className="created-tickets-header">
                <h4>Các vé đã tạo ({createdTickets.length})</h4>
          </div>
              <div className="created-tickets-items">
                {createdTickets.map((ticket, index) => (
                  <div 
                    key={ticket.id || index} 
                    className={`created-ticket-item ${editingCreatedTicketIndex === index ? 'editing' : ''}`}
                    onClick={() => handleEditCreatedTicket(index)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="created-ticket-info">
                      <Ticket size={16} />
                      <span className="created-ticket-name">{ticket.name}</span>
                      <span className="created-ticket-price">
                        {ticket.isFree ? 'Miễn phí' : `${Number(ticket.price).toLocaleString('vi-VN')} VNĐ`}
                      </span>
                      <span className="created-ticket-quantity">
                        • {ticket.quantity} vé
                      </span>
                    </div>
                    <button
                      type="button"
                      className="remove-created-ticket-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveCreatedTicket(index);
                      }}
                      title="Xóa vé"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <div className="modal-footer-actions">
            <button 
              type="button" 
              className="btn-add-more" 
              onClick={handleAddTicket}
            >
              <Plus size={18} />
              <span>Tạo thêm vé</span>
            </button>
            <button 
              type="button" 
              className="btn-save" 
              onClick={handleSave}
            >
              Lưu {createdTickets.length > 0 && `(${createdTickets.length})`}
          </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ShowtimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  showtime: Showtime | null;
  onSave: (showtime: Showtime) => void;
  eventStartTime?: string; // Thời gian bắt đầu sự kiện để validate
  eventEndTime?: string; // Thời gian kết thúc sự kiện để validate
  availableTicketTypes: TicketType[]; // Danh sách loại vé có sẵn
  onAddTicket?: () => void; // Callback để mở modal tạo vé
}

const ShowtimeModal: React.FC<ShowtimeModalProps> = ({ 
  isOpen, 
  onClose, 
  showtime, 
  onSave, 
  eventStartTime, 
  eventEndTime,
  availableTicketTypes,
  onAddTicket
}) => {
  const [formData, setFormData] = useState<Showtime>({
    startTime: '',
    endTime: '',
    ticketTypes: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (showtime) {
      setFormData({ 
        startTime: showtime.startTime || '',
        endTime: showtime.endTime || '',
        ticketTypes: showtime.ticketTypes || [],
      });
    } else {
      setFormData({
        startTime: '',
        endTime: '',
        ticketTypes: [],
      });
    }
    setErrors({});
  }, [showtime, isOpen]);

  const handleChange = (field: keyof Showtime, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleTicketTypeToggle = (ticket: TicketType) => {
    const isSelected = formData.ticketTypes.some(t => t.id === ticket.id || t.name === ticket.name);
    if (isSelected) {
      handleChange('ticketTypes', formData.ticketTypes.filter(t => 
        (t.id && ticket.id && t.id !== ticket.id) || 
        (!t.id && !ticket.id && t.name !== ticket.name)
      ));
    } else {
      handleChange('ticketTypes', [...formData.ticketTypes, ticket]);
    }
  };

  const handleSubmit = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.startTime) {
      newErrors.startTime = 'Vui lòng chọn thời gian bắt đầu suất diễn';
    }
    
    if (!formData.endTime) {
      newErrors.endTime = 'Vui lòng chọn thời gian kết thúc suất diễn';
    }
    
    if (formData.startTime && formData.endTime) {
      const startDate = new Date(formData.startTime);
      const endDate = new Date(formData.endTime);
      
      if (endDate <= startDate) {
        newErrors.endTime = 'Thời gian kết thúc suất diễn phải sau thời gian bắt đầu';
      }
      
      // Validate showtime is within event dates
      if (eventStartTime && eventEndTime) {
        const eventStart = new Date(eventStartTime);
        const eventEnd = new Date(eventEndTime);
        
        if (startDate < eventStart) {
          newErrors.startTime = 'Thời gian bắt đầu suất diễn phải sau hoặc bằng thời gian bắt đầu sự kiện';
        }
        if (endDate > eventEnd) {
          newErrors.endTime = 'Thời gian kết thúc suất diễn phải trước hoặc bằng thời gian kết thúc sự kiện';
        }
        if (startDate >= eventEnd) {
          newErrors.startTime = 'Thời gian bắt đầu suất diễn phải trước thời gian kết thúc sự kiện';
        }
        if (endDate <= eventStart) {
          newErrors.endTime = 'Thời gian kết thúc suất diễn phải sau thời gian bắt đầu sự kiện';
        }
      }
    }
    
    if (formData.ticketTypes.length === 0) {
      newErrors.ticketTypes = 'Vui lòng chọn ít nhất một loại vé';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave(formData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="ticket-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Tạo suất diễn</h3>
          <button type="button" className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-content">
          {/* Thời gian bắt đầu và kết thúc - Horizontal */}
          <div className="form-row date-time-row">
            <div className="form-field">
              <DateTimePicker
                value={formData.startTime || ''}
                onChange={(value) => {
                  handleChange('startTime', value);
                  // Clear endTime error if startTime is valid
                  if (value && formData.endTime) {
                    const startDate = new Date(value);
                    const endDate = new Date(formData.endTime);
                    if (endDate > startDate && eventEndTime) {
                      const eventEnd = new Date(eventEndTime);
                      if (endDate <= eventEnd) {
                        setErrors(prev => ({ ...prev, endTime: '' }));
                      }
                    }
                  }
                }}
                label="Thời gian bắt đầu suất diễn *"
                error={errors.startTime}
                minDate={eventStartTime ? new Date(eventStartTime) : undefined}
                maxDate={eventEndTime ? new Date(eventEndTime) : undefined}
              />
            </div>
            <div className="form-field">
              <DateTimePicker
                value={formData.endTime || ''}
                onChange={(value) => {
                  handleChange('endTime', value);
                }}
                label="Thời gian kết thúc suất diễn *"
                error={errors.endTime}
                minDate={formData.startTime ? (() => {
                  const minDate = new Date(formData.startTime);
                  minDate.setMinutes(minDate.getMinutes() + 1);
                  return minDate;
                })() : (eventStartTime ? new Date(eventStartTime) : undefined)}
                maxDate={eventEndTime ? new Date(eventEndTime) : undefined}
              />
            </div>
          </div>

          {/* Chọn loại vé */}
          <div className="form-field">
            <label className="form-label">
              <span className="required">*</span> Loại vé
            </label>
            {availableTicketTypes.length === 0 ? (
              <div className="ticket-hint-text">
                Chưa có loại vé nào. Vui lòng tạo loại vé trước.
              </div>
            ) : (
              <>
                <div className="ticket-types-checkbox-list">
                  {availableTicketTypes.map((ticket, index) => {
                    const isSelected = formData.ticketTypes.some(t => 
                      (t.id && ticket.id && t.id === ticket.id) || 
                      (!t.id && !ticket.id && t.name === ticket.name)
                    );
                    return (
                      <label key={ticket.id || index} className="checkbox-ticket-item">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleTicketTypeToggle(ticket)}
                        />
                        <div className="checkbox-ticket-info">
                          <span className="checkbox-ticket-name">{ticket.name}</span>
                          <span className="checkbox-ticket-price">
                            {ticket.isFree ? 'Miễn phí' : `${Number(ticket.price).toLocaleString('vi-VN')} đ`}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
                {onAddTicket && (
                  <button
                    type="button"
                    className="btn-create-ticket-in-showtime"
                    onClick={onAddTicket}
                  >
                    <Plus size={18} />
                    Tạo loại vé mới
                  </button>
                )}
              </>
            )}
            {errors.ticketTypes && <span className="error-message">{errors.ticketTypes}</span>}
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn-cancel" onClick={onClose}>
            Hủy
          </button>
          <button type="button" className="btn-save" onClick={handleSubmit}>
            Lưu
          </button>
        </div>
      </div>
    </div>
  );
};

interface Showtime {
  id?: string;
  startTime: string;
  endTime: string;
  ticketTypes: TicketType[];
}

interface EventDate {
  id?: string;
  startTime: string;
  endTime: string;
  ticketTypes: TicketType[];
  showtimes: Showtime[];
  isCollapsed?: boolean;
}

interface EventFormData {
  name: string;
  description: string;
  eventType: string;
  venue: string;
  useCustomVenue: boolean;
  customVenue: {
    country: string;
    province: string; // MongoId
    district: string; // MongoId
    ward: string; // MongoId
    street: string;
  };
  startTime: string; // Legacy, kept for backward compatibility
  endTime: string; // Legacy
  saleStartTime: string; // Thời gian bắt đầu bán vé
  saleEndTime: string; // Thời gian kết thúc bán vé
  eventDates: EventDate[]; // New: support multiple dates
  coverImage: File | null;
  eventImage: File | null;
  ticketTypes: TicketType[]; // Legacy: global tickets
  organizer: {
    name: string;
    logo: File | string | null;
    description: string;
  };
}

const STEPS = [
  { id: 1, label: 'Thông tin sự kiện', icon: Calendar },
  { id: 2, label: 'Thời gian & Loại vé', icon: Ticket },
];

const CUSTOM_VENUE_OPTION = 'custom';

const getVenueId = (venue: Venue) => venue._id || venue.id || '';

const formatVenueAddress = (venue: Venue) => {
  const provinceName = typeof venue.province === 'object' ? venue.province.name : '';
  const districtName = typeof venue.district === 'object' ? venue.district.name : '';
  const wardName = typeof venue.ward === 'object' ? venue.ward.name : '';

  return [venue.street, wardName, districtName, provinceName].filter(Boolean).join(', ');
};

export default function CreateEventForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const navigationAttemptRef = useRef<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [eventTypes, setEventTypes] = useState<EventType[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<TicketType | null>(null);
  const [editingTicketIndex, setEditingTicketIndex] = useState<number | null>(null);
  
  const [isOnlineEvent] = useState(false); // Always false - only offline events supported
  const [venueName, setVenueName] = useState('');
  const [selectedVenueType, setSelectedVenueType] = useState<string>(''); // 'popular' venue or 'other'
  const [descriptionHtml, setDescriptionHtml] = useState('');
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(false);

  const [confirmationMessage, setConfirmationMessage] = useState('');
  const [isEventDateCollapsed, setIsEventDateCollapsed] = useState(false);
  const [showtimeModalOpen, setShowtimeModalOpen] = useState(false);
  const [editingShowtime, setEditingShowtime] = useState<Showtime | null>(null);
  const [editingShowtimeIndex, setEditingShowtimeIndex] = useState<number | null>(null);
  const [editingEventDateIndex, setEditingEventDateIndex] = useState<number | null>(null);
  const [shouldReopenShowtimeModal, setShouldReopenShowtimeModal] = useState(false);
  const [successModalOpen, setSuccessModalOpen] = useState(false);
  const [editSuccessModalOpen, setEditSuccessModalOpen] = useState(false);
  const [createdEventId, setCreatedEventId] = useState<string | null>(null);
  const [showSaveDraftModal, setShowSaveDraftModal] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<(() => void) | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isEditingMode, setIsEditingMode] = useState(false);
  const [currentDraftIdRef, setCurrentDraftIdRef] = useState<string | null>(null); // Store current draft ID for auto-save
  const [validationError, setValidationError] = useState<string>('');
  const [paymentInfo, setPaymentInfo] = useState({
    accountHolder: '',
    accountNumber: '0',
    bankName: '',
    branch: '',
  });
  const [redInvoice, setRedInvoice] = useState({
    businessType: 'individual', // 'individual' or 'company'
    fullName: '',
    address: '',
    taxCode: '0',
  });
  
  const [formData, setFormData] = useState<EventFormData>({
    name: '',
    description: '',
    eventType: '',
    venue: '',
    useCustomVenue: false,
    customVenue: {
      country: 'Việt Nam',
      province: '',
      district: '',
      ward: '',
      street: '',
    },
    startTime: '',
    endTime: '',
    saleStartTime: '',
    saleEndTime: '',
    eventDates: [],
    coverImage: null,
    eventImage: null,
    ticketTypes: [],
    organizer: {
      name: '',
      logo: null,
      description: '',
    },
  });

  useEffect(() => {
    if (formData.venue && !selectedVenueType) {
      setSelectedVenueType(formData.venue);
    }
  }, [formData.venue, selectedVenueType]);

  // Create object URLs for image previews using useMemo
  const eventImageUrl = useMemo(() => {
    if (!formData.eventImage) {
      return '';
    }
    
    if (formData.eventImage instanceof File) {
      try {
        const url = URL.createObjectURL(formData.eventImage);
        console.log('Created eventImage URL from File:', url);
        return url;
      } catch (error) {
        console.error('Error creating eventImage URL:', error);
        return '';
      }
    }
    
    const eventImageStr = formData.eventImage as string;
    if (typeof eventImageStr === 'string') {
      // Check if it's a base64 string or URL
      if (eventImageStr.startsWith('data:') || eventImageStr.startsWith('http://') || eventImageStr.startsWith('https://')) {
        console.log('Using eventImage as string (base64 or URL):', eventImageStr.substring(0, 50) + '...');
        return eventImageStr;
      }
    }
    
    return '';
  }, [formData.eventImage]);

  const coverImageUrl = useMemo(() => {
    if (!formData.coverImage) {
      return '';
    }
    
    if (formData.coverImage instanceof File) {
      try {
        const url = URL.createObjectURL(formData.coverImage);
        console.log('Created coverImage URL from File:', url);
        return url;
      } catch (error) {
        console.error('Error creating coverImage URL:', error);
        return '';
      }
    }
    
    const coverImageStr = formData.coverImage as string;
    if (typeof coverImageStr === 'string') {
      // Check if it's a base64 string or URL
      if (coverImageStr.startsWith('data:') || coverImageStr.startsWith('http://') || coverImageStr.startsWith('https://')) {
        console.log('Using coverImage as string (base64 or URL):', coverImageStr.substring(0, 50) + '...');
        return coverImageStr;
      }
    }
    
    return '';
  }, [formData.coverImage]);

  const selectedVenue = useMemo(() => {
    if (!selectedVenueType || selectedVenueType === CUSTOM_VENUE_OPTION) {
      return null;
    }
    return venues.find((venue) => getVenueId(venue) === selectedVenueType) || null;
  }, [selectedVenueType, venues]);

  const isCustomVenue = selectedVenueType === CUSTOM_VENUE_OPTION;
  const normalizeSelectedVenueValue = (value?: string | null) => {
    if (!value) return '';
    if (value === 'Khác') return CUSTOM_VENUE_OPTION;
    return value;
  };

  const selectedVenueLabel = useMemo(() => {
    if (selectedVenue) {
      const address = formatVenueAddress(selectedVenue);
      return address || selectedVenue.name;
    }
    return venueName.trim();
  }, [selectedVenue, venueName]);

  const venueOptions = useMemo(() => {
    return venues.map((venue) => {
      const venueId = getVenueId(venue);
      const address = formatVenueAddress(venue);
      const label = address ? `${venue.name} — ${address}` : venue.name;
      return { id: venueId, label };
    });
  }, [venues]);

  // Refs to track previous URLs for cleanup
  const prevEventImageUrlRef = useRef<string>('');
  const prevCoverImageUrlRef = useRef<string>('');

  // Cleanup object URLs when they change or on unmount
  useEffect(() => {
    // Revoke previous URLs if they exist and are blob URLs
    if (prevEventImageUrlRef.current && prevEventImageUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(prevEventImageUrlRef.current);
    }
    if (prevCoverImageUrlRef.current && prevCoverImageUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(prevCoverImageUrlRef.current);
    }

    // Update refs
    prevEventImageUrlRef.current = eventImageUrl;
    prevCoverImageUrlRef.current = coverImageUrl;

    // Cleanup on unmount
    return () => {
      if (eventImageUrl && eventImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(eventImageUrl);
      }
      if (coverImageUrl && coverImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(coverImageUrl);
      }
    };
  }, [eventImageUrl, coverImageUrl]);

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  // Reset draft reference when navigating to create new event (path contains /create)
  useEffect(() => {
    const pathname = location.pathname;
    const draftId = new URLSearchParams(window.location.search).get('draftId');
    const editId = new URLSearchParams(window.location.search).get('editId');
    const editingEventId = (window as any).editingEventId;
    
    // If we're on create page and not editing anything, reset draft reference
    if (pathname.includes('/create') && !draftId && !editId && !editingEventId) {
      setCurrentDraftIdRef(null);
      setIsEditingMode(false);
    }
  }, [location.pathname, location.search]);

  // Load event data when editId/draftId is present and eventTypes are ready
  useEffect(() => {
    const draftId = new URLSearchParams(window.location.search).get('draftId');
    const editId = new URLSearchParams(window.location.search).get('editId');
    const editingEventId = (window as any).editingEventId;
    
    console.log('useEffect triggered - draftId:', draftId, 'editId:', editId, 'editingEventId:', editingEventId, 'eventTypes.length:', eventTypes.length);
    
    if (draftId) {
      console.log('Loading draft with draftId:', draftId);
      loadDraft(draftId);
      setIsEditingMode(false); // Draft is considered new event
    } else if (editId) {
      // Load pending event when editId is present
      console.log('Loading pending event with editId:', editId);
      if (eventTypes.length > 0) {
        loadPendingEvent(editId);
        setIsEditingMode(true); // Editing existing pending event
      }
    } else if (editingEventId) {
      console.log('Loading pending event with editingEventId:', editingEventId);
      if (eventTypes.length > 0) {
        loadPendingEvent(editingEventId);
        setIsEditingMode(true);
      }
    } else {
      // Creating new event - reset draft reference to allow creating new drafts
      // But only if we're actually on the create page
      if (location.pathname.includes('/create')) {
        setCurrentDraftIdRef(null);
        setIsEditingMode(false);
      }
    }
  }, [eventTypes.length, location.pathname, location.search]); // Re-run when eventTypes are loaded, pathname or search changes
  
  // Also listen for draftId changes immediately (for modal case)
  useEffect(() => {
    const draftId = new URLSearchParams(window.location.search).get('draftId');
    
    if (draftId) {
      console.log('Immediate load - draftId detected:', draftId);
      loadDraft(draftId);
      setIsEditingMode(false);
    }
  }, [location.search]); // Re-run when search params change

  // Convert base64 to File (for restoring images)
  const base64ToFile = (base64: string, filename: string): File | null => {
    try {
      const arr = base64.split(',');
      const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      return new File([u8arr], filename, { type: mime });
    } catch (error) {
      console.error('Error converting base64 to file:', error);
      return null;
    }
  };


  // Load event from API for editing
  const loadEventFromAPI = async (eventId: string) => {
    try {
      console.log('📥 [CreateEventForm] Loading event from API with ID:', eventId);
      const apiEvent = await getEventById(eventId);
      console.log('✅ [CreateEventForm] Event loaded from API:', apiEvent);
      
      // Map API event data to form state
      const event = apiEvent as any;
      
      // Get eventType ID (can be ObjectId string or populated object)
      let eventTypeId = '';
      if (event.eventType) {
        if (typeof event.eventType === 'string') {
          eventTypeId = event.eventType;
        } else if (event.eventType._id) {
          eventTypeId = event.eventType._id;
        } else if (event.eventType.id) {
          eventTypeId = event.eventType.id;
        }
      }
      
      // Get venue ID (can be ObjectId string or populated object)
      let venueId = '';
      let useCustomVenue = false;
      let customVenueData = {
        country: 'Việt Nam',
        province: '',
        district: '',
        ward: '',
        street: '',
      };
      
      if (event.customVenue) {
        // Event uses custom venue
        useCustomVenue = true;
        customVenueData = {
          country: event.customVenue.country || 'Việt Nam',
          province: typeof event.customVenue.province === 'object' 
            ? event.customVenue.province._id || event.customVenue.province.id || ''
            : event.customVenue.province || '',
          district: typeof event.customVenue.district === 'object'
            ? event.customVenue.district._id || event.customVenue.district.id || ''
            : event.customVenue.district || '',
          ward: typeof event.customVenue.ward === 'object'
            ? event.customVenue.ward._id || event.customVenue.ward.id || ''
            : event.customVenue.ward || '',
          street: event.customVenue.street || '',
        };
      } else if (event.venue) {
        // Event uses existing venue
        if (typeof event.venue === 'string') {
          venueId = event.venue;
        } else if (event.venue._id) {
          venueId = event.venue._id;
        } else if (event.venue.id) {
          venueId = event.venue.id;
        }
      }
      
      // Map ticket types
      const mappedTicketTypes = (event.ticketTypes || []).map((ticket: any, index: number) => ({
        id: ticket._id || ticket.id || `ticket_${index}`,
        name: ticket.name || '',
        price: ticket.price || 0,
        quantity: ticket.quantity || 0,
        description: ticket.description || '',
        image: ticket.image || null,
        minOrderQuantity: ticket.minOrderQuantity || 1,
        maxOrderQuantity: ticket.maxOrderQuantity || 999,
        isFree: ticket.price === 0,
      }));
      
      // Map event dates - use startTime/endTime to create eventDates array
      let eventDatesArray: any[] = [];
      if (event.startTime && event.endTime) {
        eventDatesArray = [{
          id: `date_${Date.now()}`,
          startTime: new Date(event.startTime).toISOString(),
          endTime: new Date(event.endTime).toISOString(),
          ticketTypes: mappedTicketTypes,
          showtimes: [],
        }];
      }
      
      // Set form data
      setFormData({
        name: event.name || '',
        description: event.description || '',
        eventType: eventTypeId,
        venue: venueId,
        useCustomVenue: useCustomVenue,
        customVenue: customVenueData,
        startTime: event.startTime ? new Date(event.startTime).toISOString() : '',
        endTime: event.endTime ? new Date(event.endTime).toISOString() : '',
        saleStartTime: event.ticketSaleStartDate ? new Date(event.ticketSaleStartDate).toISOString() : '',
        saleEndTime: event.ticketSaleEndDate ? new Date(event.ticketSaleEndDate).toISOString() : '',
        eventDates: eventDatesArray,
        coverImage: event.coverImage || null, // URL string from API
        eventImage: event.eventImage || null, // URL string from API
        ticketTypes: mappedTicketTypes,
        organizer: {
          name: event.nameOrganization || '',
          logo: event.logoOrganization || null, // URL string from API
          description: event.descriptionOrganization || '',
        },
      });
      
      // Set venue name if using existing venue
      if (!useCustomVenue && event.venue && typeof event.venue === 'object' && event.venue.name) {
        setVenueName(event.venue.name);
      } else if (useCustomVenue && customVenueData.street) {
        // Build venue name from custom venue
        const parts: string[] = [customVenueData.street];
        setVenueName(parts.join(', '));
      }
      
      // Set selected venue type
      if (useCustomVenue) {
        setSelectedVenueType('custom');
        // Load districts and wards if custom venue has province/district
        if (customVenueData.province) {
          try {
            const districtsData = await locationService.getDistrictsByProvince(customVenueData.province);
            setDistricts(districtsData);
            
            if (customVenueData.district) {
              const wardsData = await locationService.getWardsByDistrict(customVenueData.district);
              setWards(wardsData);
            }
          } catch (error) {
            console.error('Error loading districts/wards:', error);
          }
        }
      } else if (venueId) {
        setSelectedVenueType(venueId);
        // Find venue name from venues list
        const selectedVenue = venues.find(v => (v._id || v.id) === venueId);
        if (selectedVenue) {
          setVenueName(selectedVenue.name);
        }
      }
      
      // Set description HTML (if stored separately, otherwise use description)
      setDescriptionHtml(event.description || '');
      
      // Set confirmation message (if available, otherwise empty)
      setConfirmationMessage('');
      
      // Set payment info (if available, otherwise defaults)
      setPaymentInfo({
        accountHolder: '',
        accountNumber: '0',
        bankName: '',
        branch: '',
      });
      
      // Set red invoice (if available, otherwise defaults)
      setRedInvoice({
        businessType: 'individual',
        fullName: '',
        address: '',
        taxCode: '0',
      });
      
      // Store event ID for update
      (window as any).editingEventId = eventId;
      setIsEditingMode(true);
      setCurrentStep(1);
      
      console.log('✅ [CreateEventForm] Event data mapped to form:', {
        name: event.name,
        eventType: eventTypeId,
        venue: venueId,
        useCustomVenue,
        customVenue: customVenueData,
        startTime: event.startTime,
        endTime: event.endTime,
        ticketTypes: mappedTicketTypes.length,
        coverImage: event.coverImage ? 'Has image' : 'No image',
        eventImage: event.eventImage ? 'Has image' : 'No image',
        organizer: {
          name: event.nameOrganization,
          hasLogo: !!event.logoOrganization,
        },
      });
      
      return true;
    } catch (error: any) {
      console.error('❌ [CreateEventForm] Error loading event from API:', error);
      return false;
    }
  };

  // Load pending event from localStorage for editing (fallback)
  const loadPendingEvent = async (eventId: string) => {
    try {
      console.log('loadPendingEvent called with eventId:', eventId);
      
      // First, try to load from API
      const loadedFromAPI = await loadEventFromAPI(eventId);
      if (loadedFromAPI) {
        console.log('✅ Event loaded from API successfully');
        return;
      }
      
      // Fallback to localStorage
      console.log('⚠️ API load failed, trying localStorage...');
      const stored = localStorage.getItem('myEvents');
      if (stored) {
        const events = JSON.parse(stored);
        console.log('Events in localStorage:', events);
        // Tìm event theo ID, không chỉ pending events
        const event = events.find((e: any) => e.id === eventId || e._id === eventId);
        console.log('Found event in localStorage:', event);
        if (event) {
          // Check if event has draftData (full form data)
          if (event.draftData) {
            const loadedFormData = { ...event.draftData.formData };
            
            // Keep base64 images as strings for display (can be used directly in img src)
            // They will be converted to File when submitting if needed
            // User can upload new images to replace them
            let coverImageToSet = loadedFormData.coverImage || null;
            let eventImageToSet = loadedFormData.eventImage || null;
            let organizerLogoToSet = loadedFormData.organizer?.logo || null;
            
            // If images are base64 strings, keep them as strings for display
            // They will work directly in img src
            if (coverImageToSet && typeof coverImageToSet === 'string' && coverImageToSet.startsWith('data:')) {
              // Keep as base64 string for display - user can upload new image to replace it
            }
            
            if (eventImageToSet && typeof eventImageToSet === 'string' && eventImageToSet.startsWith('data:')) {
              // Keep as base64 string for display - user can upload new image to replace it
            }
            
            // Restore organizer logo from base64
            if (organizerLogoToSet && typeof organizerLogoToSet === 'string' && organizerLogoToSet.startsWith('data:')) {
              // Keep as base64 string for display - it will work directly in img src
            }
            
            // Restore form data from event - ensure all fields are loaded
            setFormData({
              ...loadedFormData,
              // Ensure all required fields are present
              name: loadedFormData.name || '',
              description: loadedFormData.description || '',
              eventType: loadedFormData.eventType || '',
              venue: loadedFormData.venue || '',
              useCustomVenue: loadedFormData.useCustomVenue || false,
              customVenue: loadedFormData.customVenue || {
                country: 'Việt Nam',
                province: '',
                street: '',
              },
              startTime: loadedFormData.startTime || '',
              endTime: loadedFormData.endTime || '',
              saleStartTime: loadedFormData.saleStartTime || '',
              saleEndTime: loadedFormData.saleEndTime || '',
              eventDates: loadedFormData.eventDates || [],
              coverImage: coverImageToSet,
              eventImage: eventImageToSet,
              ticketTypes: loadedFormData.ticketTypes || [],
              organizer: {
                ...loadedFormData.organizer,
                logo: organizerLogoToSet,
                name: loadedFormData.organizer?.name || '',
                description: loadedFormData.organizer?.description || '',
              },
            });
            // Khi edit, form luôn bắt đầu từ bước 1
            setCurrentStep(1);
            setVenueName(event.draftData.venueName || '');
            const pendingVenueValue = loadedFormData.venue || event.draftData.selectedVenueType;
            setSelectedVenueType(normalizeSelectedVenueValue(pendingVenueValue));
            setDescriptionHtml(event.draftData.descriptionHtml || '');
            setConfirmationMessage(event.draftData.confirmationMessage || '');
            setPaymentInfo(event.draftData.paymentInfo || {
              accountHolder: '',
              accountNumber: '0',
              bankName: '',
              branch: '',
            });
            setRedInvoice(event.draftData.redInvoice || {
              businessType: 'individual',
              fullName: '',
              address: '',
              taxCode: '0',
            });
            
            // Log để debug - kiểm tra xem tất cả thông tin đã được load chưa
            console.log('Loaded pending event data for editing:', {
              formData: {
                name: loadedFormData.name,
                description: loadedFormData.description,
                eventType: loadedFormData.eventType,
                eventDates: loadedFormData.eventDates,
                ticketTypes: loadedFormData.ticketTypes,
                customVenue: loadedFormData.customVenue,
                organizer: loadedFormData.organizer,
                coverImage: coverImageToSet ? 'Image loaded (base64 or File)' : 'No image',
                eventImage: eventImageToSet ? 'Image loaded (base64 or File)' : 'No image',
              },
              venueName: event.draftData.venueName,
              descriptionHtml: event.draftData.descriptionHtml,
              paymentInfo: event.draftData.paymentInfo,
              redInvoice: event.draftData.redInvoice,
            });
          } else {
            // If no draftData, try to reconstruct from event display data
            console.warn('Event does not have draftData, reconstructing from display data. Some fields may be missing.');
            setFormData(prev => ({
              ...prev,
              name: event.title || '',
              description: event.description || '',
              eventType: eventTypes.find(t => t.name === event.category)?._id || eventTypes.find(t => t.name === event.category)?.id || '',
              // Keep existing values for fields that can't be reconstructed
              eventDates: prev.eventDates || [],
              ticketTypes: prev.ticketTypes || [],
              customVenue: prev.customVenue || {
                country: 'Việt Nam',
                province: '',
                district: '',
                ward: '',
                street: '',
              },
              organizer: prev.organizer || {
                name: '',
                logo: null,
                description: '',
              },
            }));
            setVenueName(event.location || '');
            setCurrentStep(1);
            // Parse date and time if available
            if (event.date && event.time) {
              try {
                // Try to parse Vietnamese date format
                const [day, month, year] = event.date.split('/');
                const [hour, minute] = event.time.split(':');
                if (day && month && year && hour && minute) {
                  const dateTime = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(hour), parseInt(minute));
                  if (!isNaN(dateTime.getTime())) {
                    setFormData(prev => ({
                      ...prev,
                      startTime: dateTime.toISOString(),
                      // Create eventDates array from parsed date
                      eventDates: prev.eventDates.length > 0 ? prev.eventDates : [{
                        id: Date.now().toString(),
                        startTime: dateTime.toISOString(),
                        endTime: dateTime.toISOString(),
                        ticketTypes: [],
                        showtimes: [],
                      }],
                    }));
                  }
                }
              } catch (error) {
                console.error('Error parsing date:', error);
              }
            }
          }
          
          // Store event ID for update
          (window as any).editingEventId = eventId;
          setIsEditingMode(true);
        } else {
          console.error('Pending event not found with ID:', eventId);
        }
      }
    } catch (error) {
      console.error('Error loading pending event:', error);
    }
  };

  // Load draft from localStorage
  const loadDraft = (draftId: string) => {
    try {
      console.log('loadDraft called with draftId:', draftId);
      // Set currentDraftIdRef immediately so auto-save will update this draft
      setCurrentDraftIdRef(draftId);
      
      const stored = localStorage.getItem('myEvents');
      console.log('localStorage myEvents:', stored ? 'exists' : 'not found');
      if (stored) {
        const events = JSON.parse(stored);
        console.log('Events in localStorage:', events.length, 'events');
        console.log('Looking for draft with id:', draftId, 'and status: draft');
        const draft = events.find((e: any) => e.id === draftId && e.status === 'draft');
        console.log('Found draft:', draft ? 'yes' : 'no');
        if (draft) {
          console.log('Draft has draftData:', !!draft.draftData);
          if (draft.draftData) {
          const loadedFormData = { ...draft.draftData.formData };
          
          // Keep base64 images as strings for display (can be used directly in img src)
          // They will be converted to File when submitting if needed
          // Don't convert to File here because it may cause issues with upload
          if (loadedFormData.coverImage && typeof loadedFormData.coverImage === 'string' && loadedFormData.coverImage.startsWith('data:')) {
            // Keep as base64 string for display - user can upload new image to replace it
            // The base64 string will work directly in img src
          }
          
          if (loadedFormData.eventImage && typeof loadedFormData.eventImage === 'string' && loadedFormData.eventImage.startsWith('data:')) {
            // Keep as base64 string for display - user can upload new image to replace it
            // The base64 string will work directly in img src
          }
          
          // Restore organizer logo from base64
          if (loadedFormData.organizer?.logo && typeof loadedFormData.organizer.logo === 'string' && loadedFormData.organizer.logo.startsWith('data:')) {
            // Keep as base64 string for display - it will work directly in img src
            // No need to convert to File unless user wants to change it
          }

          // Prepare image values - ensure they are set correctly
          let coverImageToSet = loadedFormData.coverImage || null;
          let eventImageToSet = loadedFormData.eventImage || null;
          let organizerLogoToSet = loadedFormData.organizer?.logo || null;
          
          // Log images to debug
          console.log('Loading draft images:', {
            coverImage: coverImageToSet ? (typeof coverImageToSet === 'string' ? 'base64 string' : 'File object') : 'null',
            eventImage: eventImageToSet ? (typeof eventImageToSet === 'string' ? 'base64 string' : 'File object') : 'null',
            organizerLogo: organizerLogoToSet ? (typeof organizerLogoToSet === 'string' ? 'base64 string' : 'File object') : 'null',
            coverImagePreview: coverImageToSet && typeof coverImageToSet === 'string' ? coverImageToSet.substring(0, 50) + '...' : 'N/A',
            eventImagePreview: eventImageToSet && typeof eventImageToSet === 'string' ? eventImageToSet.substring(0, 50) + '...' : 'N/A',
          });
          
          // Restore form data from draft - ensure all fields are loaded
          setFormData({
            ...loadedFormData,
            // Ensure all required fields are present
            name: loadedFormData.name || '',
            description: loadedFormData.description || '',
            eventType: loadedFormData.eventType || '',
            venue: loadedFormData.venue || '',
            useCustomVenue: loadedFormData.useCustomVenue || false,
            customVenue: loadedFormData.customVenue || {
              country: 'Việt Nam',
              province: '',
              district: '',
              ward: '',
              street: '',
            },
            startTime: loadedFormData.startTime || '',
            endTime: loadedFormData.endTime || '',
            saleStartTime: loadedFormData.saleStartTime || '',
            saleEndTime: loadedFormData.saleEndTime || '',
            eventDates: loadedFormData.eventDates || [],
            coverImage: coverImageToSet,
            eventImage: eventImageToSet,
            ticketTypes: loadedFormData.ticketTypes || [],
            organizer: {
              ...loadedFormData.organizer,
              logo: organizerLogoToSet,
              name: loadedFormData.organizer?.name || '',
              description: loadedFormData.organizer?.description || '',
            },
          });
          setCurrentStep(draft.draftData.currentStep || 1);
          // isOnlineEvent always false - only offline events supported
          setVenueName(draft.draftData.venueName || '');
          const draftVenueValue = draft.draftData.formData?.venue || draft.draftData.selectedVenueType;
          setSelectedVenueType(normalizeSelectedVenueValue(draftVenueValue));
          setDescriptionHtml(draft.draftData.descriptionHtml || '');
          setConfirmationMessage(draft.draftData.confirmationMessage || '');
          setPaymentInfo(draft.draftData.paymentInfo || {
            accountHolder: '',
            accountNumber: '0',
            bankName: '',
            branch: '',
          });
          setRedInvoice(draft.draftData.redInvoice || {
            businessType: 'individual',
            fullName: '',
            address: '',
            taxCode: '0',
          });
          
          // Log để debug
          console.log('Loaded draft data for editing:', {
            formData: {
              name: loadedFormData.name,
              description: loadedFormData.description,
              eventType: loadedFormData.eventType,
              eventDates: loadedFormData.eventDates,
              ticketTypes: loadedFormData.ticketTypes,
              customVenue: loadedFormData.customVenue,
              organizer: loadedFormData.organizer,
              coverImage: coverImageToSet ? 'Image loaded (base64 or File)' : 'No image',
              eventImage: eventImageToSet ? 'Image loaded (base64 or File)' : 'No image',
            },
            venueName: draft.draftData.venueName,
            descriptionHtml: draft.draftData.descriptionHtml,
            paymentInfo: draft.draftData.paymentInfo,
            redInvoice: draft.draftData.redInvoice,
            currentStep: draft.draftData.currentStep,
          });
          } else {
            console.warn('Draft found but has no draftData:', draft);
          }
        } else {
          console.error('Draft not found with id:', draftId, 'and status: draft');
          console.log('Available drafts:', events.filter((e: any) => e.status === 'draft').map((e: any) => ({ id: e.id, title: e.title })));
        }
      } else {
        console.error('localStorage myEvents is empty or not found');
      }
    } catch (error) {
      console.error('Error loading draft:', error);
    }
  };

  // Convert File to base64 for storage
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  // Save draft to localStorage - chỉ được gọi khi người dùng chọn "Lưu vào nháp"
  const saveDraft = async (): Promise<{ success: boolean; message: string; draftId?: string }> => {
    try {
      // Khi người dùng bấm "Lưu vào nháp", luôn lưu - không cần kiểm tra điều kiện
      // Đảm bảo luôn có thể lưu ngay cả khi form trống hoặc đang edit pending event
      
      const editId = new URLSearchParams(window.location.search).get('editId');
      const editingEventId = (window as any).editingEventId;
      
      // Nếu đang edit một pending event (không phải draft), vẫn tạo draft mới với data hiện tại
      // Biến này được giữ lại để có thể sử dụng trong tương lai nếu cần xử lý khác biệt
      if ((editId || editingEventId) && isEditingMode) {
        const stored = localStorage.getItem('myEvents');
        if (stored) {
          try {
            const events = JSON.parse(stored);
            const eventIdToCheck = editId || editingEventId;
            const event = events.find((e: any) => e.id === eventIdToCheck);
            // Nếu đang edit pending event, vẫn cho phép lưu draft mới
            if (event && event.status !== 'draft') {
              console.log('Creating draft from pending event edit');
            }
          } catch (error) {
            console.error('Error checking event status:', error);
          }
        }
      }

      // Convert File objects to base64 for storage (với timeout để tránh block UI)
      let coverImageBase64 = null;
      let eventImageBase64 = null;
      
      try {
        if (formData.coverImage instanceof File) {
          try {
            const result = await Promise.race([
              fileToBase64(formData.coverImage),
              new Promise<string | null>((resolve) => setTimeout(() => resolve(null), 5000)) // Timeout 5s
            ]);
            coverImageBase64 = result;
          } catch (error) {
            console.error('Error converting cover image:', error);
            // Tiếp tục với null nếu có lỗi
          }
        } else if (typeof formData.coverImage === 'string') {
          coverImageBase64 = formData.coverImage;
        }
      } catch (error) {
        console.error('Error processing cover image:', error);
      }

      try {
        if (formData.eventImage instanceof File) {
          try {
            const result = await Promise.race([
              fileToBase64(formData.eventImage),
              new Promise<string | null>((resolve) => setTimeout(() => resolve(null), 5000)) // Timeout 5s
            ]);
            eventImageBase64 = result;
          } catch (error) {
            console.error('Error converting event image:', error);
          }
        } else if (typeof formData.eventImage === 'string') {
          eventImageBase64 = formData.eventImage;
        }
      } catch (error) {
        console.error('Error processing event image:', error);
      }

      // Convert organizer logo to base64
      let organizerLogoBase64 = null;
      try {
        if (formData.organizer?.logo instanceof File) {
          try {
            const result = await Promise.race([
              fileToBase64(formData.organizer.logo),
              new Promise<string | null>((resolve) => setTimeout(() => resolve(null), 5000)) // Timeout 5s
            ]);
            organizerLogoBase64 = result;
          } catch (error) {
            console.error('Error converting organizer logo:', error);
          }
        } else if (typeof formData.organizer?.logo === 'string') {
          organizerLogoBase64 = formData.organizer.logo;
        }
      } catch (error) {
        console.error('Error processing organizer logo:', error);
      }

      // Create serializable form data
      const serializableFormData = {
        ...formData,
        coverImage: coverImageBase64,
        eventImage: eventImageBase64,
        ticketTypes: formData.ticketTypes.map(ticket => ({
          ...ticket,
          image: ticket.image instanceof File ? null : ticket.image, // Don't store File objects
        })),
        organizer: {
          ...formData.organizer,
          logo: organizerLogoBase64,
        },
      };

      const draftData = {
        formData: serializableFormData,
        currentStep,
        isOnlineEvent,
        venueName,
        selectedVenueType,
        descriptionHtml,
        confirmationMessage,
        paymentInfo,
        redInvoice,
      };

      // Lấy events từ localStorage với error handling
      let events: any[] = [];
      try {
        const stored = localStorage.getItem('myEvents');
        if (stored) {
          events = JSON.parse(stored);
          // Đảm bảo events là array
          if (!Array.isArray(events)) {
            events = [];
          }
        }
      } catch (error) {
        console.error('Error reading localStorage:', error);
        events = [];
      }
      
      // Check if editing a specific draft (from URL query params)
      const urlDraftId = new URLSearchParams(window.location.search).get('draftId');
      
      // Find existing draft or create new one
      let existingDraft: any = null;
      let draftId: string;
      
      // Priority order:
      // 1. urlDraftId from URL (when explicitly editing a draft)
      // 2. currentDraftIdRef if it exists and draft still exists
      // 3. Create new draft ALWAYS (đảm bảo luôn có draftId)
      
      if (urlDraftId) {
        // If editing a specific draft from URL, use it
        existingDraft = events.find((e: any) => e.id === urlDraftId && e.status === 'draft');
        draftId = urlDraftId;
        setCurrentDraftIdRef(urlDraftId);
      } else if (currentDraftIdRef) {
        // Check if currentDraftIdRef still exists and is a draft
        existingDraft = events.find((e: any) => e.id === currentDraftIdRef && e.status === 'draft');
        if (existingDraft) {
          // Draft still exists, continue using it
          draftId = currentDraftIdRef;
        } else {
          // Draft doesn't exist, create new one
          draftId = `draft-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          setCurrentDraftIdRef(draftId);
        }
      } else {
        // Always create a new draft with unique ID
        draftId = `draft-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        setCurrentDraftIdRef(draftId);
      }
      
      // Create preview image URL
      let previewImage = '/Logo.png';
      if (coverImageBase64) {
        previewImage = coverImageBase64;
      } else if (existingDraft?.image) {
        previewImage = existingDraft.image;
      }
      
      const draftEvent = {
        id: draftId,
        title: formData.name.trim() || 'Sự kiện chưa có tên',
        date: formData.startTime 
          ? new Date(formData.startTime).toLocaleDateString('vi-VN')
          : 'Chưa có ngày',
        time: formData.startTime
          ? new Date(formData.startTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          : 'Chưa có giờ',
        location: selectedVenueLabel || 'Chưa có địa điểm',
        image: previewImage,
        status: 'draft' as const,
        category: eventTypes.find(t => (t._id || t.id) === formData.eventType)?.name || 'Chưa chọn loại',
        description: formData.description || 'Chưa có mô tả',
        price: formData.ticketTypes.length > 0 
          ? typeof formData.ticketTypes[0].price === 'string' 
            ? parseFloat(formData.ticketTypes[0].price) || 0
            : formData.ticketTypes[0].price || 0
          : 0,
        attendees: 0,
        draftData, // Store full form data
        updatedAt: new Date().toISOString(),
      };

      // Always try to update existing draft first, then add if not found
      const draftIndex = events.findIndex((e: any) => e.id === draftId && e.status === 'draft');
      if (draftIndex !== -1) {
        // Update existing draft (this prevents creating duplicates)
        events[draftIndex] = draftEvent;
        console.log('✅ Updated existing draft:', draftId);
      } else {
        // If draft not found, add it
        events.unshift(draftEvent);
        console.log('✅ Created new draft:', draftId);
      }
      
      // Ensure currentDraftIdRef is set
      setCurrentDraftIdRef(draftId);

      // Lưu vào localStorage với error handling và retry logic
      try {
        // Giới hạn số lượng events để tránh vượt quota (chỉ giữ 100 events gần nhất)
        if (events.length > 100) {
          // Giữ lại 100 events gần nhất (sắp xếp theo updatedAt nếu có)
          events = events
            .sort((a, b) => {
              const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
              const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
              return bTime - aTime; // Mới nhất trước
            })
            .slice(0, 100);
        }

        localStorage.setItem('myEvents', JSON.stringify(events));
        console.log('✅ Draft saved successfully to localStorage:', draftId);
        
        return {
          success: true,
          message: 'Đã lưu vào nháp thành công!',
          draftId: draftId
        };
      } catch (error: any) {
        // Nếu vẫn vượt quota, thử xóa các events cũ hơn
        if (error.name === 'QuotaExceededError') {
          console.warn('⚠️ localStorage quota exceeded, removing older events');
          
          // Giữ lại chỉ 50 events gần nhất
          try {
            events = events
              .sort((a, b) => {
                const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
                const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
                return bTime - aTime;
              })
              .slice(0, 50);
            
            // Đảm bảo draft hiện tại luôn được giữ lại
            const currentDraftIndex = events.findIndex((e: any) => e.id === draftId);
            if (currentDraftIndex === -1) {
              // Nếu draft hiện tại bị xóa, thêm lại vào đầu
              events.unshift(draftEvent);
            }
            
            localStorage.setItem('myEvents', JSON.stringify(events));
            console.log('✅ Draft saved after cleaning old events:', draftId);
            
            return {
              success: true,
              message: 'Đã lưu vào nháp thành công! (Đã xóa một số nháp cũ để giải phóng dung lượng)',
              draftId: draftId
            };
          } catch (retryError) {
            console.error('❌ Error saving draft even after cleanup:', retryError);
            return {
              success: false,
              message: 'Không thể lưu vào nháp. Dung lượng localStorage đã đầy. Vui lòng xóa một số nháp cũ.'
            };
          }
        } else {
          console.error('❌ Error saving draft:', error);
          return {
            success: false,
            message: `Lỗi khi lưu vào nháp: ${error.message || 'Lỗi không xác định'}`
          };
        }
      }
    } catch (error: any) {
      console.error('❌ Error in saveDraft function:', error);
      return {
        success: false,
        message: `Lỗi khi lưu vào nháp: ${error.message || 'Lỗi không xác định'}`
      };
    }
  };

  // Check if form has unsaved changes
  useEffect(() => {
    const hasData = Boolean(
      formData.name.trim() || 
      formData.description.trim() || 
      formData.eventType || 
      venueName.trim() ||
      selectedVenueType ||
      formData.ticketTypes.length > 0 ||
      formData.startTime ||
      formData.endTime ||
      formData.eventDates.length > 0 ||
      formData.coverImage ||
      formData.eventImage ||
      descriptionHtml.trim() ||
      formData.organizer.name.trim() ||
      formData.organizer.description.trim() ||
      formData.organizer.logo ||
      paymentInfo.accountHolder.trim() ||
      paymentInfo.accountNumber !== '0' ||
      paymentInfo.bankName.trim() ||
      paymentInfo.branch.trim() ||
      redInvoice.fullName.trim() ||
      redInvoice.address.trim() ||
      redInvoice.taxCode !== '0' ||
      formData.customVenue.province ||
      formData.customVenue.district ||
      formData.customVenue.ward ||
      formData.customVenue.street.trim()
    );
    
    setHasUnsavedChanges(hasData);
  }, [formData, venueName, selectedVenueType, descriptionHtml, paymentInfo, redInvoice]);

  // Auto-save đã bị tắt - chỉ lưu vào nháp khi người dùng chọn "Lưu vào nháp" trong modal
  // useEffect(() => {
  //   // Auto-save logic đã được tắt theo yêu cầu
  //   // Chỉ lưu vào nháp khi người dùng chọn "Lưu vào nháp" trong modal
  // }, [formData, currentStep, isOnlineEvent, venueName, selectedVenueType, isEditingMode]);

  // Custom navigation wrapper to intercept navigation attempts (not used directly, but kept for reference)
  // Navigation is intercepted via click handler instead

  // Intercept Link clicks and navigation attempts
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const link = target.closest('a[href]') as HTMLAnchorElement;
      
      if (link && link.href) {
        const href = link.getAttribute('href');
        if (href && href.startsWith('/') && href !== location.pathname) {
          e.preventDefault();
          e.stopPropagation();
          navigationAttemptRef.current = href;
          setShowSaveDraftModal(true);
          setPendingNavigation(() => () => {
            const targetPath = navigationAttemptRef.current;
            if (targetPath && typeof targetPath === 'string') {
              navigate(targetPath);
            }
            navigationAttemptRef.current = null;
            setShowSaveDraftModal(false);
            setPendingNavigation(null);
          });
        }
      }
    };

    // Override window history to catch browser back/forward buttons
    let isBlocking = false;
    const handlePopState = (e: PopStateEvent) => {
      if (hasUnsavedChanges && !isBlocking) {
        isBlocking = true;
        // Push state back to prevent navigation
        window.history.pushState(null, '', location.pathname);
        setShowSaveDraftModal(true);
        setPendingNavigation(() => () => {
          isBlocking = false;
          window.history.back();
          setShowSaveDraftModal(false);
          setPendingNavigation(null);
        });
      }
    };

    // Push current state to history stack to enable back button detection
    window.history.pushState(null, '', location.pathname);
    
    document.addEventListener('click', handleClick, true);
    window.addEventListener('popstate', handlePopState);

    return () => {
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [hasUnsavedChanges, location.pathname, navigate]);

  // Save draft when navigating away (beforeunload)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = 'Bạn có thay đổi chưa lưu. Bạn có muốn lưu vào nháp không?';
        return e.returnValue;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  const loadData = async () => {
    try {
      const [types, venueList, provinceList] = await Promise.all([
        getEventTypes(),
        getAllVenues(),
        locationService.getAllProvinces(),
      ]);
      setEventTypes(types.filter(t => t.isActive));
      setVenues(venueList);
      setProvinces(provinceList);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  // Load districts when province changes
  useEffect(() => {
    const loadDistricts = async () => {
      if (formData.customVenue.province) {
        try {
          setLoadingLocations(true);
          console.log('Loading districts for province:', formData.customVenue.province);
          const data = await locationService.getDistrictsByProvince(formData.customVenue.province);
          console.log('Districts loaded:', data);
          setDistricts(data);
          // Reset district and ward when province changes
          setFormData(prev => ({
            ...prev,
            customVenue: {
              ...prev.customVenue,
              district: '',
              ward: ''
            }
          }));
          setWards([]);
        } catch (error) {
          console.error('Error loading districts:', error);
          console.error('Error details:', (error as any).response?.data || (error as any).message);
        } finally {
          setLoadingLocations(false);
        }
      } else {
        setDistricts([]);
        setWards([]);
      }
    };
    loadDistricts();
  }, [formData.customVenue.province]);

  // Load wards when district changes
  useEffect(() => {
    const loadWards = async () => {
      if (formData.customVenue.district) {
        try {
          setLoadingLocations(true);
          const data = await locationService.getWardsByDistrict(formData.customVenue.district);
          setWards(data);
          // Reset ward when district changes
          setFormData(prev => ({
            ...prev,
            customVenue: {
              ...prev.customVenue,
              ward: ''
            }
          }));
        } catch (error) {
          console.error('Error loading wards:', error);
        } finally {
          setLoadingLocations(false);
        }
      } else {
        setWards([]);
      }
    };
    loadWards();
  }, [formData.customVenue.district]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => {
      const newFormData = (() => {
        if (field.includes('.')) {
          const [parent, child] = field.split('.');
          return {
            ...prev,
            [parent]: {
              ...(prev[parent as keyof EventFormData] as any),
              [child]: value,
            },
          };
        }
        return { ...prev, [field]: value };
      })();

      // Validate endTime when startTime changes
      if (field === 'startTime' && value && newFormData.endTime) {
        const startDate = new Date(value);
        const endDate = new Date(newFormData.endTime);
        const timeDiff = endDate.getTime() - startDate.getTime();
        const minutesDiff = timeDiff / (1000 * 60); // Convert to minutes
        
        if (endDate <= startDate) {
          // Clear endTime if it's invalid
          newFormData.endTime = '';
          setErrors(prev => ({ ...prev, endTime: 'Thời gian kết thúc phải sau thời gian bắt đầu' }));
        } else if (minutesDiff < 30) {
          setErrors(prev => ({ ...prev, endTime: 'Thời gian kết thúc phải cách thời gian bắt đầu ít nhất 30 phút' }));
        } else {
          setErrors(prev => ({ ...prev, endTime: '' }));
        }
      }

      // Validate endTime when it changes
      if (field === 'endTime' && value && newFormData.startTime) {
        const startDate = new Date(newFormData.startTime);
        const endDate = new Date(value);
        const timeDiff = endDate.getTime() - startDate.getTime();
        const minutesDiff = timeDiff / (1000 * 60); // Convert to minutes
        
        if (endDate <= startDate) {
          setErrors(prev => ({ ...prev, endTime: 'Thời gian kết thúc phải sau thời gian bắt đầu' }));
        } else if (minutesDiff < 30) {
          setErrors(prev => ({ ...prev, endTime: 'Thời gian kết thúc phải cách thời gian bắt đầu ít nhất 30 phút' }));
        } else {
          setErrors(prev => ({ ...prev, endTime: '' }));
        }
      }

      // When startTime changes, validate sale times
      if (field === 'startTime' && value) {
        const eventStartDate = new Date(value);
        // Validate saleStartTime
        if (newFormData.saleStartTime) {
          const saleStartDate = new Date(newFormData.saleStartTime);
          if (saleStartDate >= eventStartDate) {
            setErrors(prev => ({ ...prev, saleStartTime: 'Thời gian bắt đầu bán vé phải trước thời gian bắt đầu sự kiện' }));
          } else {
            setErrors(prev => ({ ...prev, saleStartTime: '' }));
          }
        }
        // Validate saleEndTime
        if (newFormData.saleEndTime) {
          const saleEndDate = new Date(newFormData.saleEndTime);
          if (saleEndDate >= eventStartDate) {
            setErrors(prev => ({ ...prev, saleEndTime: 'Thời gian kết thúc bán vé phải trước thời gian bắt đầu sự kiện' }));
          } else {
            setErrors(prev => ({ ...prev, saleEndTime: '' }));
          }
        }
      }

      // Validate saleStartTime when it changes
      if (field === 'saleStartTime' && value) {
        const saleStartDate = new Date(value);
        const now = new Date();
        
        // Allow from current time (can sell now)
        if (saleStartDate < now) {
          setErrors(prev => ({ ...prev, saleStartTime: 'Thời gian bắt đầu bán vé phải từ hiện tại trở đi' }));
        } else if (newFormData.startTime) {
          const eventStartDate = new Date(newFormData.startTime);
          if (saleStartDate >= eventStartDate) {
            setErrors(prev => ({ ...prev, saleStartTime: 'Thời gian bắt đầu bán vé phải trước thời gian bắt đầu sự kiện' }));
          } else {
            setErrors(prev => ({ ...prev, saleStartTime: '' }));
            // If saleEndTime exists and becomes invalid, clear it
            if (newFormData.saleEndTime) {
              const saleEndDate = new Date(newFormData.saleEndTime);
              if (saleEndDate <= saleStartDate || saleEndDate >= eventStartDate) {
                newFormData.saleEndTime = '';
                setErrors(prev => ({ ...prev, saleEndTime: '' }));
              }
            }
          }
        } else {
          setErrors(prev => ({ ...prev, saleStartTime: '' }));
        }
      }
      
      // When endTime changes, validate sale times
      if (field === 'endTime' && value) {
        const eventEndDate = new Date(value);
        // Validate saleStartTime
        if (newFormData.saleStartTime) {
          const saleStartDate = new Date(newFormData.saleStartTime);
          if (saleStartDate >= eventEndDate) {
            setErrors(prev => ({ ...prev, saleStartTime: 'Thời gian bắt đầu bán vé phải nhỏ hơn thời gian sự kiện kết thúc' }));
          } else {
            setErrors(prev => ({ ...prev, saleStartTime: '' }));
          }
        }
        // Validate saleEndTime
        if (newFormData.saleEndTime) {
          const saleEndDate = new Date(newFormData.saleEndTime);
          if (saleEndDate >= eventEndDate) {
            setErrors(prev => ({ ...prev, saleEndTime: 'Hạn cuối bán vé phải nhỏ hơn thời gian sự kiện kết thúc' }));
          } else {
            setErrors(prev => ({ ...prev, saleEndTime: '' }));
          }
        }
      }

      // Validate saleEndTime when it changes
      if (field === 'saleEndTime' && value) {
        if (newFormData.saleStartTime) {
          const saleStartDate = new Date(newFormData.saleStartTime);
          const saleEndDate = new Date(value);
          
          if (saleEndDate <= saleStartDate) {
            setErrors(prev => ({ ...prev, saleEndTime: 'Thời gian kết thúc bán vé phải sau thời gian bắt đầu bán vé' }));
          } else if (newFormData.startTime) {
            const eventStartDate = new Date(newFormData.startTime);
            if (saleEndDate >= eventStartDate) {
              setErrors(prev => ({ ...prev, saleEndTime: 'Thời gian kết thúc bán vé phải trước thời gian bắt đầu sự kiện' }));
            } else {
              setErrors(prev => ({ ...prev, saleEndTime: '' }));
            }
          } else {
            setErrors(prev => ({ ...prev, saleEndTime: '' }));
          }
        } else {
          setErrors(prev => ({ ...prev, saleEndTime: 'Vui lòng chọn thời gian bắt đầu bán vé trước' }));
        }
      }

      return newFormData;
    });

    // Real-time validation
    const validateFieldRealTime = (fieldName: string, fieldValue: any) => {
      let error = '';
      
      switch (fieldName) {
        case 'name':
          if (!fieldValue || !fieldValue.trim()) {
            error = 'Vui lòng nhập tên sự kiện';
          } else if (fieldValue.trim().length < 3) {
            error = 'Tên sự kiện phải có ít nhất 3 ký tự';
          }
          break;
        
        case 'eventType':
          if (!fieldValue) {
            error = 'Vui lòng chọn loại sự kiện';
          }
          break;
        
        case 'startTime':
          if (!fieldValue) {
            error = 'Vui lòng chọn thời gian bắt đầu';
          } else {
            const now = new Date();
            const oneMinuteFromNow = new Date(now.getTime() + 60000);
            const startDate = new Date(fieldValue);
            if (startDate <= oneMinuteFromNow) {
              error = 'Thời gian bắt đầu phải ít nhất 1 phút trong tương lai';
            }
          }
          break;
        
        case 'organizer.name':
          if (!fieldValue || !fieldValue.trim()) {
            error = 'Vui lòng nhập tên ban tổ chức';
          }
          break;
        
        case 'organizer.description':
          if (!fieldValue || !fieldValue.trim()) {
            error = 'Vui lòng nhập thông tin ban tổ chức';
          }
          break;
        
        case 'customVenue.province':
          if (isCustomVenue && !fieldValue) {
            error = 'Vui lòng chọn tỉnh/thành phố';
          }
          break;
        
        case 'customVenue.district':
          if (isCustomVenue && !fieldValue) {
            error = 'Vui lòng chọn quận/huyện';
          }
          break;
        
        case 'customVenue.ward':
          if (isCustomVenue && !fieldValue) {
            error = 'Vui lòng chọn phường/xã';
          }
          break;
        
        case 'customVenue.street':
          if (isCustomVenue && (!fieldValue || !fieldValue.trim())) {
            error = 'Vui lòng nhập số nhà, đường';
          }
          break;
      }

      // Update error state
      if (error) {
        setErrors(prev => ({ ...prev, [field]: error }));
      } else {
        // Clear error if field is now valid
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors[field];
          return newErrors;
        });
      }
    };

    // Validate the changed field
    validateFieldRealTime(field, value);
    
    // Clear validation error banner when user starts fixing errors
    if (errors[field] && validationError) {
      setValidationError('');
    }
  };

  const handleImageUpload = async (type: 'coverImage' | 'eventImage', file: File | null) => {
    console.log('handleImageUpload called:', { type, file: file?.name || 'null', fileSize: file?.size });
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Vui lòng chọn file ảnh');
        return;
      }
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert('Kích thước file không được vượt quá 10MB');
        return;
      }
      
      try {
        // Convert File to base64 immediately to ensure it can be saved to localStorage
        const base64String = await fileToBase64(file);
        console.log('Converted file to base64, length:', base64String.length);
        
        setFormData(prev => {
          const updated = { ...prev, [type]: base64String };
          console.log('FormData updated with base64:', { type, hasImage: !!base64String });
          return updated;
        });
      } catch (error) {
        console.error('Error converting file to base64:', error);
        alert('Có lỗi xảy ra khi xử lý hình ảnh. Vui lòng thử lại.');
      }
    } else {
      // Remove image
      setFormData(prev => {
        const updated = { ...prev, [type]: null };
        console.log('FormData updated: removed', type);
        return updated;
      });
    }
  };

  const handleAddTicket = () => {
    // Clear event date index to ensure we're adding to global ticketTypes
    (window as any).__currentEventDateIndex = undefined;
    setEditingTicket(null);
    setEditingTicketIndex(null);
    setTicketModalOpen(true);
  };

  const handleEditTicket = (index: number) => {
    // Clear event date index to ensure we're editing global ticket
    (window as any).__currentEventDateIndex = undefined;
    setEditingTicket(formData.ticketTypes[index]);
    setEditingTicketIndex(index);
    setTicketModalOpen(true);
  };

  const handleSaveTicket = (ticket: TicketType) => {
    const eventDateIndex = (window as any).__currentEventDateIndex;
    
    // Check if we need to reopen showtime modal after saving ticket
    const shouldReopen = shouldReopenShowtimeModal;
    
    if (eventDateIndex !== undefined && eventDateIndex !== null) {
      // Save ticket to specific event date
      if (editingTicketIndex !== null) {
        // Update existing ticket in event date
        setFormData(prev => ({
          ...prev,
          eventDates: prev.eventDates.map((date, i) => 
            i === eventDateIndex
              ? {
                  ...date,
                  ticketTypes: date.ticketTypes.map((t, j) => 
                    j === editingTicketIndex ? ticket : t
                  ),
                }
              : date
          ),
        }));
      } else {
        // Add new ticket to event date
        setFormData(prev => ({
          ...prev,
          eventDates: prev.eventDates.map((date, i) => 
            i === eventDateIndex
              ? {
                  ...date,
                  ticketTypes: [...date.ticketTypes, { ...ticket, id: Date.now().toString() }],
                }
              : date
          ),
        }));
      }
    } else {
      // Save to global ticketTypes
      if (editingTicketIndex !== null && editingTicketIndex >= 0) {
        // Update existing ticket
        setFormData(prev => ({
          ...prev,
          ticketTypes: prev.ticketTypes.map((t, i) => 
            i === editingTicketIndex ? { ...ticket, id: t.id || Date.now().toString() } : t
          ),
        }));
      } else {
        // Add new ticket
        setFormData(prev => ({
          ...prev,
          ticketTypes: [...prev.ticketTypes, { ...ticket, id: Date.now().toString() }],
        }));
      }
    }
    
    setTicketModalOpen(false);
    setEditingTicket(null);
    setEditingTicketIndex(null);
    (window as any).__currentEventDateIndex = undefined;
    
    // Reopen showtime modal if needed
    if (shouldReopenShowtimeModal) {
      setShouldReopenShowtimeModal(false);
      setTimeout(() => {
        setShowtimeModalOpen(true);
      }, 100);
    }
  };

  const handleRemoveTicket = (index: number) => {
    // Clear editing state if removing the ticket being edited
    if (editingTicketIndex === index) {
      setEditingTicket(null);
      setEditingTicketIndex(null);
      setTicketModalOpen(false);
    } else if (editingTicketIndex !== null && editingTicketIndex > index) {
      // Adjust editing index if removing a ticket before the one being edited
      setEditingTicketIndex(editingTicketIndex - 1);
    }
    
    setFormData(prev => {
      const newTicketTypes = prev.ticketTypes.filter((_, i) => i !== index);
      
      // Clear errors related to ticket types if list becomes empty
      if (prev.ticketTypes.length === 1) {
        setErrors(prevErrors => {
          const newErrors = { ...prevErrors };
          delete newErrors.ticketTypes;
          return newErrors;
        });
      }
      
      return {
      ...prev,
        ticketTypes: newTicketTypes,
      };
    });
  };

  // Event Date handlers
  const handleAddEventDate = () => {
    // If this is the first event date and we have startTime/endTime, use them
    const isFirst = formData.eventDates.length === 0;
    const newEventDate: EventDate = {
      id: Date.now().toString(),
      startTime: isFirst && formData.startTime ? formData.startTime : '',
      endTime: isFirst && formData.endTime ? formData.endTime : '',
      ticketTypes: isFirst ? [...formData.ticketTypes] : [],
      showtimes: [],
      isCollapsed: false,
    };
    setFormData(prev => ({
      ...prev,
      eventDates: [...prev.eventDates, newEventDate],
    }));
  };

  const handleUpdateEventDate = (index: number, field: keyof EventDate, value: any) => {
    setFormData(prev => ({
      ...prev,
      eventDates: prev.eventDates.map((date, i) => 
        i === index ? { ...date, [field]: value } : date
      ),
    }));
  };

  const handleToggleEventDateCollapse = (index: number) => {
    setFormData(prev => ({
      ...prev,
      eventDates: prev.eventDates.map((date, i) => 
        i === index ? { ...date, isCollapsed: !date.isCollapsed } : date
      ),
    }));
  };

  const handleRemoveEventDate = (index: number) => {
    setFormData(prev => ({
      ...prev,
      eventDates: prev.eventDates.filter((_, i) => i !== index),
    }));
  };

  // Showtime handlers
  const handleAddShowtime = (eventDateIndex: number) => {
    // Ensure event date exists
    if (formData.eventDates.length === 0) {
      const newEventDate: EventDate = {
        id: Date.now().toString(),
        startTime: formData.startTime || '',
        endTime: formData.endTime || '',
        ticketTypes: [...formData.ticketTypes],
        showtimes: [],
        isCollapsed: false,
      };
      setFormData(prev => ({
        ...prev,
        eventDates: [newEventDate],
      }));
      setEditingEventDateIndex(0);
    } else {
      setEditingEventDateIndex(eventDateIndex);
    }
    setEditingShowtime(null);
    setEditingShowtimeIndex(null);
    setShowtimeModalOpen(true);
  };

  const handleEditShowtime = (eventDateIndex: number, showtimeIndex: number) => {
    setEditingEventDateIndex(eventDateIndex);
    setEditingShowtimeIndex(showtimeIndex);
    setEditingShowtime(formData.eventDates[eventDateIndex].showtimes[showtimeIndex]);
    setShowtimeModalOpen(true);
  };

  const handleSaveShowtime = (showtime: Showtime) => {
    if (editingEventDateIndex === null) return;

    if (editingShowtimeIndex !== null) {
      // Update existing showtime
      setFormData(prev => ({
        ...prev,
        eventDates: prev.eventDates.map((date, i) => 
          i === editingEventDateIndex 
            ? {
                ...date,
                showtimes: date.showtimes.map((st, j) => 
                  j === editingShowtimeIndex ? { ...showtime, id: st.id || Date.now().toString() } : st
                ),
              }
            : date
        ),
      }));
    } else {
      // Add new showtime
      setFormData(prev => ({
        ...prev,
        eventDates: prev.eventDates.map((date, i) => 
          i === editingEventDateIndex 
            ? { ...date, showtimes: [...date.showtimes, { ...showtime, id: Date.now().toString() }] }
            : date
        ),
      }));
    }

    setShowtimeModalOpen(false);
    setEditingShowtime(null);
    setEditingShowtimeIndex(null);
    setEditingEventDateIndex(null);
  };

  const handleRemoveShowtime = (eventDateIndex: number, showtimeIndex: number) => {
    setFormData(prev => ({
      ...prev,
      eventDates: prev.eventDates.map((date, i) => 
        i === eventDateIndex 
          ? { ...date, showtimes: date.showtimes.filter((_, j) => j !== showtimeIndex) }
          : date
      ),
    }));
  };

  const validateStep = (step: number): { isValid: boolean; errors: Record<string, string> } => {
    const newErrors: Record<string, string> = {};

    switch (step) {
      case 1:
        // Validate cover image
        if (!formData.coverImage) {
          newErrors.coverImage = 'Vui lòng upload ảnh nền sự kiện';
        }
        
        // Validate event name
        if (!formData.name.trim()) {
          newErrors.name = 'Vui lòng nhập tên sự kiện';
        } else if (formData.name.trim().length < 3) {
          newErrors.name = 'Tên sự kiện phải có ít nhất 3 ký tự';
        }
        
        // Validate event type
        if (!formData.eventType) {
          newErrors.eventType = 'Vui lòng chọn loại sự kiện';
        }
        
        // Validate venue
        if (!selectedVenueType) {
          newErrors.selectedVenueType = 'Vui lòng chọn địa điểm sự kiện';
        } else if (isCustomVenue) {
            // Chỉ validate các trường địa chỉ khi chọn "Khác"
            if (!venueName.trim()) {
              newErrors.venueName = 'Vui lòng nhập tên địa điểm';
            }
            if (!formData.customVenue.province) {
              newErrors['customVenue.province'] = 'Vui lòng chọn tỉnh/thành phố';
            }
            if (!formData.customVenue.district) {
              newErrors['customVenue.district'] = 'Vui lòng chọn quận/huyện';
            }
            if (!formData.customVenue.ward) {
              newErrors['customVenue.ward'] = 'Vui lòng chọn phường/xã';
            }
            if (!formData.customVenue.street.trim()) {
              newErrors['customVenue.street'] = 'Vui lòng nhập số nhà, đường';
            }
        } else if (!formData.venue) {
          newErrors.selectedVenueType = 'Vui lòng chọn địa điểm hợp lệ';
        }
        
        // Validate organizer info
        if (!formData.organizer.name.trim()) {
          newErrors['organizer.name'] = 'Vui lòng nhập tên ban tổ chức';
        }
        if (!formData.organizer.description.trim()) {
          newErrors['organizer.description'] = 'Vui lòng nhập thông tin ban tổ chức';
        }
        if (!formData.organizer.logo) {
          newErrors['organizer.logo'] = 'Vui lòng upload logo ban tổ chức';
        }
        break;
      case 2:
        // Step 2: Time & Tickets - Validate time and tickets
        const now = new Date();
        const oneMinuteFromNow = new Date(now.getTime() + 60000); // 1 minute buffer
        
        if (!formData.startTime) {
          newErrors.startTime = 'Vui lòng chọn thời gian bắt đầu';
        } else {
          const startDate = new Date(formData.startTime);
          if (startDate <= oneMinuteFromNow) {
            newErrors.startTime = 'Thời gian bắt đầu phải ít nhất 1 phút trong tương lai';
          }
        }
        
        if (!formData.endTime) {
          newErrors.endTime = 'Vui lòng chọn thời gian kết thúc';
        } else if (formData.startTime) {
          const startDate = new Date(formData.startTime);
          const endDate = new Date(formData.endTime);
          const timeDiff = endDate.getTime() - startDate.getTime();
          const minutesDiff = timeDiff / (1000 * 60); // Convert to minutes
          
          if (endDate <= startDate) {
            newErrors.endTime = 'Thời gian bắt đầu sự kiện phải nhỏ hơn thời gian kết thúc sự kiện';
          } else if (minutesDiff < 30) {
            newErrors.endTime = 'Thời gian kết thúc phải cách thời gian bắt đầu ít nhất 30 phút';
          }
        }
        
        // Validate saleStartTime
        if (formData.saleStartTime) {
          const saleStartDate = new Date(formData.saleStartTime);
          const now = new Date();
          
          // Allow from current time (can sell now)
          if (saleStartDate < now) {
            newErrors.saleStartTime = 'Thời gian bắt đầu bán vé phải từ hiện tại trở đi';
          }
          
          // Validate saleStartTime is before event startTime
          if (formData.startTime) {
            const eventStartDate = new Date(formData.startTime);
            if (saleStartDate >= eventStartDate) {
              newErrors.saleStartTime = 'Thời gian bắt đầu bán vé phải trước thời gian bắt đầu sự kiện';
            }
          }
        }
        
        // Validate saleEndTime
        if (formData.saleEndTime) {
          if (formData.saleStartTime) {
            const saleStartDate = new Date(formData.saleStartTime);
            const saleEndDate = new Date(formData.saleEndTime);
            
            if (saleEndDate <= saleStartDate) {
              newErrors.saleEndTime = 'Thời gian kết thúc bán vé phải sau thời gian bắt đầu bán vé';
            } else if (formData.startTime) {
              const eventStartDate = new Date(formData.startTime);
              if (saleEndDate >= eventStartDate) {
                newErrors.saleEndTime = 'Thời gian kết thúc bán vé phải trước thời gian bắt đầu sự kiện';
              }
            }
          } else {
            newErrors.saleEndTime = 'Vui lòng chọn thời gian bắt đầu bán vé trước';
          }
        }
        
        if (formData.ticketTypes.length === 0) {
          newErrors.ticketTypes = 'Vui lòng thêm ít nhất một loại vé';
        } else {
          formData.ticketTypes.forEach((ticket, index) => {
            if (!ticket.name || !ticket.name.trim()) {
              newErrors[`ticketTypes.${index}.name`] = 'Vui lòng nhập tên vé';
            }
            
            const ticketPriceNum = typeof ticket.price === 'string' ? parseFloat(ticket.price) || 0 : ticket.price;
            if (!ticket.isFree) {
              if (isNaN(ticketPriceNum) || ticketPriceNum < 0) {
                newErrors[`ticketTypes.${index}.price`] = 'Giá vé phải là số hợp lệ và lớn hơn hoặc bằng 0';
              }
            }
            
            const ticketQuantityNum = typeof ticket.quantity === 'string' ? parseInt(String(ticket.quantity), 10) : ticket.quantity;
            if (isNaN(ticketQuantityNum) || ticketQuantityNum <= 0 || !Number.isInteger(ticketQuantityNum)) {
              newErrors[`ticketTypes.${index}.quantity`] = 'Số lượng phải là số nguyên dương';
            }
          });
        }
        break;
      case 5:
        if (!formData.organizer.name.trim()) newErrors['organizer.name'] = 'Vui lòng nhập tên ban tổ chức';
        if (!formData.organizer.description.trim()) newErrors['organizer.description'] = 'Vui lòng nhập thông tin ban tổ chức';
        break;
    }

    setErrors(newErrors);
    return { isValid: Object.keys(newErrors).length === 0, errors: newErrors };
  };

  // Hàm scroll đến phần tử có lỗi đầu tiên
  const scrollToFirstError = () => {
    // Đợi một chút để DOM cập nhật với error messages
    setTimeout(() => {
      // Lấy key lỗi đầu tiên từ errors object
      const firstErrorKey = Object.keys(errors)[0];
      
      if (!firstErrorKey) return;
      
      // Tìm phần tử có data-field tương ứng với key lỗi
      let scrollTarget: HTMLElement | null = null;
      
      // Thử tìm theo data-field trước
      scrollTarget = document.querySelector(`[data-field="${firstErrorKey}"]`) as HTMLElement;
      
      // Nếu không tìm thấy, thử tìm form-section hoặc form-group chứa field đó
      if (!scrollTarget) {
        // Escape special characters in CSS selector
        const escapeSelector = (str: string) => {
          return str.replace(/[!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~]/g, '\\$&');
        };
        
        const escapedKey = escapeSelector(firstErrorKey);
        
        // Tìm input/select/textarea có name hoặc id tương ứng
        // Chỉ sử dụng ID selector nếu key không chứa dấu chấm (vì ID không thể có dấu chấm)
        const idSelector = firstErrorKey.includes('.') ? '' : `#${escapedKey}`;
        const selector = `input[name="${firstErrorKey}"], select[name="${firstErrorKey}"], textarea[name="${firstErrorKey}"]${idSelector ? `, ${idSelector}` : ''}`;
        
        try {
          const fieldElement = document.querySelector(selector) as HTMLElement;
          
          if (fieldElement) {
            scrollTarget = fieldElement.closest('.form-section') || 
                          fieldElement.closest('.form-group') || 
                          fieldElement;
          }
        } catch (e) {
          // Nếu selector không hợp lệ, bỏ qua và tìm error message
          console.warn('Invalid selector:', selector);
        }
      }
      
      // Nếu vẫn không tìm thấy, tìm error-message đầu tiên
      if (!scrollTarget) {
        const errorMessage = document.querySelector('.error-message') as HTMLElement;
        if (errorMessage) {
          scrollTarget = errorMessage.closest('.form-section') || 
                        errorMessage.closest('.form-group') || 
                        errorMessage;
        }
      }
      
      // Nếu tìm thấy, scroll đến đó
      if (scrollTarget) {
        const headerOffset = 100;
        const elementPosition = scrollTarget.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });

        // Focus vào input nếu có thể
        const inputElement = scrollTarget.querySelector('input, select, textarea') as HTMLElement;
        if (inputElement && inputElement.focus) {
          setTimeout(() => {
            inputElement.focus();
          }, 300);
        }
      }
    }, 100);
  };

  const handleNext = () => {
    const validationResult = validateStep(currentStep);
    if (validationResult.isValid) {
      setValidationError('');
      // Nếu đang ở bước cuối, gọi handleSubmit thay vì chuyển bước
      if (currentStep === STEPS.length) {
        handleSubmit();
      } else {
        setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
      }
    } else {
      // Hiển thị thông báo lỗi tổng quát
      const stepNames = ['Thông tin sự kiện', 'Thời gian & Loại vé'];
      const stepName = stepNames[currentStep - 1] || `Bước ${currentStep}`;
      
      // Log errors để debug
      console.log('Validation failed for step', currentStep, 'Errors:', validationResult.errors);
      
      // Tạo danh sách các trường bị lỗi để hiển thị rõ ràng hơn
      const errorFields = Object.keys(validationResult.errors);
      let errorMessage = `Vui lòng nhập đúng thông tin ở phần "${stepName}". `;
      
      if (errorFields.length > 0) {
        const fieldLabels: Record<string, string> = {
          'coverImage': 'ảnh nền sự kiện',
          'name': 'tên sự kiện',
          'eventType': 'loại sự kiện',
          'selectedVenueType': 'địa điểm sự kiện',
          'venueName': 'tên địa điểm',
          'customVenue.province': 'tỉnh/thành phố',
          'customVenue.district': 'quận/huyện',
          'customVenue.ward': 'phường/xã',
          'customVenue.street': 'số nhà, đường',
          'organizer.name': 'tên ban tổ chức',
          'organizer.description': 'thông tin ban tổ chức',
          'organizer.logo': 'logo ban tổ chức'
        };
        
        const missingFields = errorFields
          .map(field => fieldLabels[field] || field)
          .filter(Boolean);
        
        if (missingFields.length > 0) {
          errorMessage += `Vui lòng kiểm tra: ${missingFields.join(', ')}.`;
        } else {
          errorMessage += 'Vui lòng kiểm tra và sửa các trường được đánh dấu đỏ.';
        }
      } else {
        errorMessage += 'Vui lòng kiểm tra và sửa các trường được đánh dấu đỏ.';
      }
      
      setValidationError(errorMessage);
      
      // Nếu có lỗi, scroll đến phần tử có lỗi đầu tiên
      scrollToFirstError();
      
      // Tự động ẩn thông báo sau 5 giây
      setTimeout(() => {
        setValidationError('');
      }, 5000);
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    // Validate all steps before submitting
    for (let step = 1; step <= currentStep; step++) {
      const validationResult = validateStep(step);
      if (!validationResult.isValid) {
        // If validation fails, go to the first step with errors
        setCurrentStep(step);
        const stepNames = ['Thông tin sự kiện', 'Thời gian & Loại vé'];
        const stepName = stepNames[step - 1] || `Bước ${step}`;
        setValidationError(`Vui lòng nhập đúng thông tin ở phần "${stepName}". Vui lòng kiểm tra và sửa các trường được đánh dấu đỏ.`);
        scrollToFirstError();
        
        // Tự động ẩn thông báo sau 5 giây
        setTimeout(() => {
          setValidationError('');
        }, 5000);
        return;
      }
    }
    
    // Clear validation error if all steps are valid
    setValidationError('');

    setLoading(true);
    try {
      // Validate dates before submitting
      let eventStartTime: Date;
      if (formData.eventDates.length > 0) {
        eventStartTime = new Date(formData.eventDates[0].startTime);
      } else if (formData.startTime) {
        eventStartTime = new Date(formData.startTime);
      } else {
        throw new Error('Vui lòng nhập thời gian bắt đầu sự kiện');
      }

      // Validate ticket sale times
      if (!formData.saleStartTime || !formData.saleEndTime) {
        throw new Error('Vui lòng nhập đầy đủ thời gian bán vé');
      }

      const saleStartTime = new Date(formData.saleStartTime);
      const saleEndTime = new Date(formData.saleEndTime);

      // Validate: saleEndTime <= startTime (bán vé phải kết thúc trước khi sự kiện bắt đầu)
      if (saleEndTime > eventStartTime) {
        throw new Error('Thời gian kết thúc bán vé phải trước thời gian bắt đầu sự kiện');
      }

      // Validate: saleStartTime < saleEndTime
      if (saleEndTime <= saleStartTime) {
        throw new Error('Thời gian kết thúc bán vé phải sau thời gian bắt đầu bán vé');
      }

      // Validate organizer info before submitting
      if (!formData.organizer.name || !formData.organizer.name.trim()) {
        throw new Error('Vui lòng nhập tên ban tổ chức');
      }
      if (!formData.organizer.description || !formData.organizer.description.trim()) {
        throw new Error('Vui lòng nhập thông tin ban tổ chức');
      }
      if (!formData.organizer.logo) {
        throw new Error('Vui lòng upload logo ban tổ chức');
      }

      const submitData = new FormData();
      
      // Basic info - truncate to reasonable lengths to avoid "Field value too long" error
      const maxEventNameLength = 200;
      const maxDescriptionLength = 5000;
      submitData.append('name', formData.name.trim().substring(0, maxEventNameLength));
      if (formData.description) {
        submitData.append('description', formData.description.substring(0, maxDescriptionLength));
      }
      
      // Validate eventType - phải là MongoDB ObjectId
      if (!formData.eventType) {
        throw new Error('Vui lòng chọn loại sự kiện');
      }
      // Đảm bảo eventType là MongoDB ObjectId hợp lệ (24 ký tự hex)
      const eventTypeId = formData.eventType.trim();
      if (!/^[0-9a-fA-F]{24}$/.test(eventTypeId)) {
        throw new Error('Loại sự kiện không hợp lệ. Vui lòng chọn lại.');
      }
      submitData.append('eventType', eventTypeId);
      
      // Venue - Only offline events supported
      if (isCustomVenue) {
        // Khi chọn "Khác", gửi địa chỉ đầy đủ
        const maxStreetLength = 200;
        const customVenueData = {
          country: formData.customVenue.country || 'Việt Nam',
          province: formData.customVenue.province,
          district: formData.customVenue.district,
          ward: formData.customVenue.ward,
          street: formData.customVenue.street.trim().substring(0, maxStreetLength),
        };
        
        // Append customVenue fields individually for proper parsing
        submitData.append('customVenue[country]', customVenueData.country);
        submitData.append('customVenue[province]', customVenueData.province);
        submitData.append('customVenue[district]', customVenueData.district);
        submitData.append('customVenue[ward]', customVenueData.ward);
        submitData.append('customVenue[street]', customVenueData.street);
      } else if (formData.venue) {
        submitData.append('venue', formData.venue);
      } else {
        throw new Error('Vui lòng chọn địa điểm sự kiện hợp lệ');
      }
      
      // Dates - use eventDates if available, otherwise use legacy startTime/endTime
      if (formData.eventDates.length > 0) {
        // Use first event date for backward compatibility
        const firstDate = formData.eventDates[0];
        submitData.append('startTime', new Date(firstDate.startTime).toISOString());
        submitData.append('endTime', new Date(firstDate.endTime).toISOString());
      } else {
        submitData.append('startTime', new Date(formData.startTime).toISOString());
        submitData.append('endTime', new Date(formData.endTime).toISOString());
      }
      
      // Sale times - Backend yêu cầu ticketSaleStartDate và ticketSaleEndDate
      // Đã validate ở trên, giờ chỉ cần append
      submitData.append('ticketSaleStartDate', saleStartTime.toISOString());
      submitData.append('ticketSaleEndDate', saleEndTime.toISOString());
      
      // Images - Handle both File objects, base64 strings, and URL strings
      // When updating, if image is URL string (from API), send it as string
      // If it's File or base64, send as File
      if (formData.coverImage) {
        if (formData.coverImage instanceof File) {
          submitData.append('coverImage', formData.coverImage);
        } else {
          const coverImageStr = formData.coverImage as string;
          if (coverImageStr.startsWith('data:')) {
            // If it's base64, convert to File before submitting
            const file = base64ToFile(coverImageStr, 'cover-image.jpg');
            if (file) {
              submitData.append('coverImage', file);
            }
          } else if (coverImageStr.startsWith('http://') || coverImageStr.startsWith('https://')) {
            // If it's a URL string (from API), send as string for update
            submitData.append('coverImage', coverImageStr);
          }
        }
      }
      if (formData.eventImage) {
        if (formData.eventImage instanceof File) {
          submitData.append('eventImage', formData.eventImage);
        } else {
          const eventImageStr = formData.eventImage as string;
          if (eventImageStr.startsWith('data:')) {
            // If it's base64, convert to File before submitting
            const file = base64ToFile(eventImageStr, 'event-image.jpg');
            if (file) {
              submitData.append('eventImage', file);
            }
          } else if (eventImageStr.startsWith('http://') || eventImageStr.startsWith('https://')) {
            // If it's a URL string (from API), send as string for update
            submitData.append('eventImage', eventImageStr);
          }
        }
      }
      
      // Tickets - format properly, ensure price and quantity are numbers
      const maxTicketNameLength = 100;
      const formattedTickets = formData.ticketTypes.map(ticket => ({
        name: ticket.name.trim().substring(0, maxTicketNameLength),
        price: typeof ticket.price === 'string' ? parseFloat(ticket.price) || 0 : ticket.price,
        quantity: typeof ticket.quantity === 'string' ? parseInt(String(ticket.quantity), 10) : ticket.quantity,
      }));
      
      formattedTickets.forEach((ticket, index) => {
        submitData.append(`ticketTypes[${index}][name]`, ticket.name);
        submitData.append(`ticketTypes[${index}][price]`, String(ticket.price));
        submitData.append(`ticketTypes[${index}][quantity]`, String(ticket.quantity));
      });
      
      // Organizer - format properly
      // Backend expects nameOrganization, logoOrganization, descriptionOrganization (not organizer[name])
      const nameOrganization = formData.organizer.name.trim() || '';
      const descriptionOrganization = formData.organizer.description.trim() || '';
      
      // Validate organizer name (required by backend)
      if (!nameOrganization || nameOrganization.length === 0) {
        throw new Error('Vui lòng nhập tên ban tổ chức');
      }
      
      // Validate organizer logo (required by backend)
      if (!formData.organizer.logo) {
        throw new Error('Vui lòng upload logo ban tổ chức');
      }
      
      // Ensure nameOrganization is always a string (required by backend)
      // Truncate to reasonable length to avoid "Field value too long" error
      const maxOrgNameLength = 200; // Reasonable limit for organization name
      const maxOrgDescriptionLength = 1000; // Reasonable limit for organization description
      submitData.append('nameOrganization', nameOrganization.substring(0, maxOrgNameLength));
      submitData.append('descriptionOrganization', descriptionOrganization.substring(0, maxOrgDescriptionLength));
      
      // Organizer Logo - handle both File and string
      // Backend middleware cloudinaryUpload processes files from req.files and sets req.body[fieldName] = url
      // Route has both "organizerLogo" and "logoOrganization" in cloudinaryUpload fields
      // Validation requires logoOrganization to be a non-empty string
      // Solution: Send file via logoOrganization field so middleware processes it and sets req.body.logoOrganization = url
      if (formData.organizer.logo instanceof File) {
        // Send file via logoOrganization field (not organizerLogo)
        // Middleware will: 1) Upload file to Cloudinary, 2) Set req.body.logoOrganization = url
        // This ensures validation passes because middleware sets the URL before validation runs
        submitData.append('logoOrganization', formData.organizer.logo);
        // Also send via organizerLogo for backward compatibility (if backend uses this field)
        submitData.append('organizerLogo', formData.organizer.logo);
      } else if (formData.organizer.logo && typeof formData.organizer.logo === 'string') {
        // If it's already a URL string, use it directly
        const logoUrl = String(formData.organizer.logo);
        // Truncate URL to reasonable length (max 500 chars for URLs)
        const maxUrlLength = 500;
        submitData.append('logoOrganization', logoUrl.substring(0, maxUrlLength));
        submitData.append('organizer[logo]', logoUrl.substring(0, maxUrlLength));
      } else {
        // This should not happen if frontend validation works correctly
        // But if it does, send a placeholder to help debug
        console.warn('[CreateEventForm] No organizer logo provided, but validation requires it');
        submitData.append('logoOrganization', '');
      }
      
      // Keep organizer[name] and organizer[description] for backward compatibility if needed
      submitData.append('organizer[name]', nameOrganization.substring(0, maxOrgNameLength));
      submitData.append('organizer[description]', descriptionOrganization.substring(0, maxOrgDescriptionLength));

      // Check if editing existing pending event
      const editingEventId = (window as any).editingEventId;
      
      if (editingEventId) {
        // If editing, get the backend event ID (MongoDB _id)
        // The editingEventId should be the MongoDB _id from the backend
        // But we also check the event in localStorage to be sure
        let backendEventId = editingEventId;
        
        // Try to get the backend ID from localStorage event
        const stored = localStorage.getItem('myEvents');
        if (stored) {
          try {
            const events = JSON.parse(stored);
            const existingEvent = events.find((e: any) => e.id === editingEventId);
            // If the event has a backendId or _id field, use that
            if (existingEvent && (existingEvent.backendId || existingEvent._id)) {
              backendEventId = existingEvent.backendId || existingEvent._id;
            }
            // If editingEventId looks like a MongoDB ObjectId (24 hex chars), use it directly
            else if (/^[0-9a-fA-F]{24}$/.test(editingEventId)) {
              backendEventId = editingEventId;
            }
          } catch (error) {
            console.error('Error parsing localStorage events:', error);
          }
        }
        
        console.log('📝 [CreateEventForm] Updating event:', {
          editingEventId,
          backendEventId,
          isFormData: submitData instanceof FormData
        });
        
        // Gọi backend để cập nhật sự kiện
        try {
          const response = await updateOrganizerEvent(backendEventId, submitData as any);
          
          console.log('✅ [CreateEventForm] Event updated successfully:', response);
          
          // Update localStorage with the updated event data
          await handleViewEventDetails();
          
          setLoading(false);
          setEditSuccessModalOpen(true);
          setHasUnsavedChanges(false); // Reset unsaved changes flag
          
          // Auto close modal after 3 seconds and navigate
          setTimeout(() => {
            setEditSuccessModalOpen(false);
            navigate('/dashboard/events');
          }, 3000);
          
          return;
        } catch (updateError: any) {
          console.error('❌ [CreateEventForm] Error updating event:', updateError);
          console.error('❌ [CreateEventForm] Error response:', updateError.response?.data);
          console.error('❌ [CreateEventForm] Error details:', updateError.response?.data?.details);
          
          let errorMessage = 'Không thể cập nhật sự kiện';
          
          // Extract detailed error message
          if (updateError.response?.data) {
            const errorData = updateError.response.data;
            
            // Check for validation errors
            if (errorData.details) {
              if (Array.isArray(errorData.details)) {
                const firstError = errorData.details[0];
                if (typeof firstError === 'string') {
                  errorMessage = firstError;
                } else if (firstError?.messages && Array.isArray(firstError.messages)) {
                  errorMessage = firstError.messages[0];
                } else if (firstError?.field && firstError?.messages) {
                  errorMessage = `${firstError.field}: ${firstError.messages[0]}`;
                }
              } else if (typeof errorData.details === 'string') {
                errorMessage = errorData.details;
              }
            } else if (errorData.message) {
              errorMessage = errorData.message;
            }
          } else if (updateError.message) {
            errorMessage = updateError.message;
          }
          
          // Translate common error messages
          if (errorMessage.includes('Organizer name and logo are required')) {
            errorMessage = 'Vui lòng nhập đầy đủ tên ban tổ chức và logo ban tổ chức';
          } else if (errorMessage.includes('Organizer name') && errorMessage.includes('required')) {
            errorMessage = 'Vui lòng nhập tên ban tổ chức';
          } else if (errorMessage.includes('Organizer logo') && errorMessage.includes('required')) {
            errorMessage = 'Vui lòng upload logo ban tổ chức';
          } else if (errorMessage.includes('Event not found')) {
            errorMessage = 'Không tìm thấy sự kiện. Vui lòng thử lại.';
          } else if (errorMessage.includes('Validation failed')) {
            errorMessage = 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại các trường bắt buộc.';
          }
          
          setValidationError(errorMessage);
          setLoading(false);
          alert(errorMessage);
          return;
        }
      }
      
      // Gọi backend để tạo sự kiện mới (organizer)
      const response = await createOrganizerEvent(submitData as any);

      // Lấy eventId từ nhiều cấu trúc response khác nhau
      let eventId: string | null = null;
      if (response && typeof response === 'object') {
        eventId =
          (response as any)?._id ||
          (response as any)?.id ||
          (response as any)?.data?._id ||
          (response as any)?.data?.id ||
          (response as any)?.event?._id ||
          (response as any)?.event?.id ||
          null;
      }

      setCreatedEventId(eventId);
      setLoading(false);
      setSuccessModalOpen(true);
      setHasUnsavedChanges(false); // Reset unsaved changes flag
    } catch (error: any) {
      console.error('Error creating event:', error);
      let errorMessage = error.response?.data?.message || error.message || 'Không thể tạo sự kiện';
      
      // Translate common error messages
      if (errorMessage.includes('Organizer name and logo are required')) {
        errorMessage = 'Vui lòng nhập đầy đủ tên ban tổ chức và logo ban tổ chức';
      } else if (errorMessage.includes('Organizer name') && errorMessage.includes('required')) {
        errorMessage = 'Vui lòng nhập tên ban tổ chức';
      } else if (errorMessage.includes('Organizer logo') && errorMessage.includes('required')) {
        errorMessage = 'Vui lòng upload logo ban tổ chức';
      }
      
      // Show error in a more user-friendly way
      setValidationError(errorMessage);
      // Scroll to organizer section if organizer-related error
      if (errorMessage.includes('ban tổ chức')) {
        setTimeout(() => {
          const organizerSection = document.querySelector('.organizer-section');
          if (organizerSection) {
            organizerSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      }
      
      alert(errorMessage);
      setLoading(false);
    }
  };

  const handleViewEventDetails = async () => {
    // Strip HTML tags from description for display
    const stripHtml = (html: string) => {
      const tmp = document.createElement('DIV');
      tmp.innerHTML = html;
      return tmp.textContent || tmp.innerText || '';
    };

    // Convert File to base64 for localStorage storage
    const fileToBase64 = (file: File): Promise<string> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
      });
    };

    // Get image URL - convert File to base64 for localStorage
    let imageUrl = '';
    if (formData.coverImage instanceof File) {
      try {
        imageUrl = await fileToBase64(formData.coverImage);
      } catch (error) {
        console.error('Error converting image to base64:', error);
        imageUrl = URL.createObjectURL(formData.coverImage);
      }
    } else if (formData.coverImage) {
      imageUrl = formData.coverImage;
    }

    // Prepare draft data for storage
    // KHÔNG lưu images base64 vào localStorage để tránh vượt quota
    // Chỉ lưu URL nếu đã upload, hoặc null nếu là File (sẽ upload khi submit)
    let coverImageUrl = null;
    let eventImageUrl = null;
    let organizerLogoUrl = null;
    
    // Chỉ lưu URL string, không lưu File hoặc base64
    if (typeof formData.coverImage === 'string') {
      coverImageUrl = formData.coverImage;
    } else if (formData.coverImage instanceof File) {
      // Nếu là File, không lưu vào localStorage (sẽ upload khi submit)
      coverImageUrl = null;
    }

    if (typeof formData.eventImage === 'string') {
      eventImageUrl = formData.eventImage;
    } else if (formData.eventImage instanceof File) {
      eventImageUrl = null;
    }

    if (typeof formData.organizer.logo === 'string') {
      organizerLogoUrl = formData.organizer.logo;
    } else if (formData.organizer.logo instanceof File) {
      organizerLogoUrl = null;
    }

    const serializableFormData = {
      ...formData,
      coverImage: coverImageUrl, // Chỉ lưu URL, không lưu base64
      eventImage: eventImageUrl,
      ticketTypes: formData.ticketTypes.map(ticket => ({
        ...ticket,
        image: ticket.image instanceof File ? null : (typeof ticket.image === 'string' ? ticket.image : null),
      })),
      organizer: {
        ...formData.organizer,
        logo: organizerLogoUrl, // Chỉ lưu URL, không lưu base64
      },
    };

    const draftData = {
      formData: serializableFormData,
      currentStep,
      isOnlineEvent,
      venueName,
      selectedVenueType,
      descriptionHtml,
      confirmationMessage,
      paymentInfo,
      redInvoice,
    };

    // Format event data for MyEventsPage
    const editingEventId = (window as any).editingEventId;
    
    // Update or add event in localStorage
    const stored = localStorage.getItem('myEvents');
    let events = stored ? JSON.parse(stored) : [];
    
    // Get original event status if editing
    let originalStatus: 'pending' | 'upcoming' | 'past' | 'draft' = 'pending';
    if (editingEventId) {
      const existingEvent = events.find((e: any) => e.id === editingEventId);
      if (existingEvent && existingEvent.status) {
        originalStatus = existingEvent.status;
      }
    }
    
    // Chỉ lưu URL string, không lưu base64 để tránh vượt quota localStorage
    // Nếu imageUrl là base64 (bắt đầu với 'data:'), chỉ lưu null hoặc URL nhỏ
    let imageUrlForStorage: string | null = null;
    if (imageUrl && typeof imageUrl === 'string') {
      // Nếu là base64, không lưu (quá lớn)
      if (imageUrl.startsWith('data:')) {
        imageUrlForStorage = null; // Không lưu base64 vào localStorage
      } else {
        // Nếu là URL thông thường, lưu bình thường
        imageUrlForStorage = imageUrl;
      }
    }
    
    // Tối ưu draftData: không lưu base64 images
    const optimizedDraftData = {
      ...draftData,
      formData: {
        ...draftData.formData,
        // Đảm bảo không có base64 trong draftData
        coverImage: (() => {
          const img: any = draftData.formData.coverImage;
          if (typeof img === 'string' && img.startsWith('data:')) {
            return null;
          }
          return img;
        })(),
        eventImage: (() => {
          const img: any = draftData.formData.eventImage;
          if (typeof img === 'string' && img.startsWith('data:')) {
            return null;
          }
          return img;
        })(),
        organizer: {
          ...draftData.formData.organizer,
          logo: (() => {
            const logo: any = draftData.formData.organizer.logo;
            if (typeof logo === 'string' && logo.startsWith('data:')) {
              return null;
            }
            return logo;
          })(),
        },
      },
    };
    
    const eventData = {
      id: editingEventId || createdEventId || `event_${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: formData.name,
      description: descriptionHtml ? stripHtml(descriptionHtml) : (formData.description || ''),
      date: formData.eventDates.length > 0 
        ? new Date(formData.eventDates[0].startTime).toLocaleDateString('vi-VN')
        : formData.startTime 
          ? new Date(formData.startTime).toLocaleDateString('vi-VN')
          : '',
      time: formData.eventDates.length > 0
        ? new Date(formData.eventDates[0].startTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        : formData.startTime
          ? new Date(formData.startTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          : '',
      location: (() => {
        if (selectedVenue && !isCustomVenue) {
          const address = formatVenueAddress(selectedVenue);
          return address || selectedVenue.name;
        }
        if (formData.customVenue.street) {
          const parts: string[] = [formData.customVenue.street];
          const selectedWard = wards.find(w => w._id === formData.customVenue.ward);
          const selectedDistrict = districts.find(d => d._id === formData.customVenue.district);
          const selectedProvince = provinces.find(p => p._id === formData.customVenue.province);
          if (selectedWard) parts.push(selectedWard.name);
          if (selectedDistrict) parts.push(selectedDistrict.name);
          if (selectedProvince) parts.push(selectedProvince.name);
          return parts.join(', ');
        }
        return '';
      })(),
      image: imageUrlForStorage, // Chỉ lưu URL, không lưu base64
      status: editingEventId ? originalStatus : ('pending' as const), // Keep original status when editing
      category: eventTypes.find(t => (t._id || t.id) === formData.eventType)?.name || '',
      price: formData.ticketTypes.length > 0 
        ? typeof formData.ticketTypes[0].price === 'string' 
          ? parseFloat(formData.ticketTypes[0].price) || 0
          : formData.ticketTypes[0].price || 0
        : 0,
      attendees: editingEventId ? (events.find((e: any) => e.id === editingEventId)?.attendees || 0) : 0, // Keep original attendees count
      draftData: optimizedDraftData, // Store optimized form data (no base64 images)
    };
    
    if (editingEventId) {
      // Update existing pending event
      const index = events.findIndex((e: any) => e.id === editingEventId);
      if (index >= 0) {
        // Preserve original status and other fields
        const originalEvent = events[index];
        events[index] = {
          ...eventData,
          status: originalEvent.status, // Keep original status (should be 'pending')
          attendees: originalEvent.attendees || 0, // Keep original attendees
        };
        
        // Giới hạn số lượng events để tránh vượt quota (chỉ giữ 50 events gần nhất)
        if (events.length > 50) {
          events = events.slice(0, 50);
        }
        
        try {
          localStorage.setItem('myEvents', JSON.stringify(events));
        } catch (error: any) {
          // Nếu vẫn vượt quota, xóa các events cũ nhất
          if (error.name === 'QuotaExceededError') {
            console.warn('⚠️ localStorage quota exceeded, removing old events');
            // Giữ lại chỉ 20 events gần nhất
            events = events.slice(0, 20);
            localStorage.setItem('myEvents', JSON.stringify(events));
          } else {
            throw error;
          }
        }
        
        // Clear editing flag
        delete (window as any).editingEventId;
        
        // Show edit success modal
        setEditSuccessModalOpen(true);
        setHasUnsavedChanges(false); // Reset unsaved changes flag
        
        // Auto close modal after 3 seconds and navigate
        setTimeout(() => {
          setEditSuccessModalOpen(false);
          // Check if we're in edit modal, close it instead of navigating
          if ((window as any).__editModalClose) {
            (window as any).__editModalClose();
          } else {
            navigate('/dashboard/events?status=pending');
          }
        }, 3000);
        
        return; // Don't navigate immediately, let modal handle it
      }
    } else {
      // Add new event
      events.unshift(eventData);
      
      // Delete draft when event is successfully created (only if created from draft)
      events = events.filter((e: any) => e.status !== 'draft');
      
      // Giới hạn số lượng events để tránh vượt quota (chỉ giữ 50 events gần nhất)
      if (events.length > 50) {
        events = events.slice(0, 50);
      }
      
      try {
        localStorage.setItem('myEvents', JSON.stringify(events));
      } catch (error: any) {
        // Nếu vẫn vượt quota, xóa các events cũ nhất
        if (error.name === 'QuotaExceededError') {
          console.warn('⚠️ localStorage quota exceeded, removing old events');
          // Giữ lại chỉ 20 events gần nhất
          events = events.slice(0, 20);
          localStorage.setItem('myEvents', JSON.stringify(events));
        } else {
          throw error;
        }
      }

      // Navigate to MyEventsPage with status=pending and event data
      // Check if we're in edit modal, close it instead of navigating
      if ((window as any).__editModalClose) {
        (window as any).__editModalClose();
      } else {
        navigate('/dashboard/events?status=pending', {
          state: { newEvent: eventData }
        });
      }
    }
  };

  // Handle save draft modal actions (for new event)
  const handleSaveDraftAndLeave = async () => {
    try {
      // Hiển thị loading state nếu cần
      const result = await saveDraft();
      
      if (result.success) {
        // Hiển thị thông báo thành công
        console.log('✅ Draft saved:', result.message);
        
        // Có thể hiển thị toast notification ở đây nếu có
        // showNotificationModal(result.message, 'success');
        
        // Đóng modal và điều hướng
        setShowSaveDraftModal(false);
        if (pendingNavigation) {
          pendingNavigation();
          setPendingNavigation(null);
        }
        setHasUnsavedChanges(false);
        navigationAttemptRef.current = null;
      } else {
        // Hiển thị thông báo lỗi
        console.error('❌ Draft save failed:', result.message);
        alert(result.message || 'Không thể lưu vào nháp. Vui lòng thử lại.');
        
        // Không đóng modal nếu lưu thất bại, để người dùng có thể thử lại
        // setShowSaveDraftModal(false);
      }
    } catch (error: any) {
      console.error('❌ Error in handleSaveDraftAndLeave:', error);
      alert(`Lỗi: ${error.message || 'Không thể lưu vào nháp. Vui lòng thử lại.'}`);
    }
  };


  const handleLeaveWithoutSaving = () => {
    setShowSaveDraftModal(false);
    if (pendingNavigation) {
      pendingNavigation();
      setPendingNavigation(null);
    }
    setHasUnsavedChanges(false);
    navigationAttemptRef.current = null;
  };

  const handleCancelLeave = () => {
    setShowSaveDraftModal(false);
    setPendingNavigation(null);
    navigationAttemptRef.current = null;
    // Restore history state if needed
    if (navigationAttemptRef.current) {
      window.history.pushState(null, '', location.pathname);
    }
  };

  const handleCreateNewEvent = () => {
    // Reset form
    setFormData({
      name: '',
      description: '',
      eventType: '',
      venue: '',
      useCustomVenue: false,
      customVenue: {
        country: 'Việt Nam',
        province: '',
        district: '',
        ward: '',
        street: '',
      },
      startTime: '',
      endTime: '',
      saleStartTime: '',
      saleEndTime: '',
      eventDates: [],
      coverImage: null,
      eventImage: null,
      ticketTypes: [],
      organizer: {
        name: '',
        logo: null,
        description: '',
      },
    });
    setSelectedVenueType('');
    setVenueName('');
    // isOnlineEvent always false - only offline events supported
    setPaymentInfo({
      accountHolder: '',
      accountNumber: '0',
      bankName: '',
      branch: '',
    });
    setRedInvoice({
      businessType: 'individual',
      fullName: '',
      address: '',
      taxCode: '0',
    });
    setDescriptionHtml('');
    setConfirmationMessage('');
    setCurrentStep(1);
    setErrors({});
    setSuccessModalOpen(false);
    setCreatedEventId(null);
    setLoading(false);
  };


  // Build full address string for Google Maps
  const buildFullAddress = () => {
    // Nếu chọn địa điểm có sẵn từ backend
    if (selectedVenue && !isCustomVenue) {
      const address = formatVenueAddress(selectedVenue);
      return address || selectedVenue.name;
    }
    
    // Nếu chọn "Khác" và có địa chỉ đầy đủ
    const parts: string[] = [];
    if (formData.customVenue.street) parts.push(formData.customVenue.street);
    
    // Get names from provinces/districts/wards arrays
    const selectedWard = wards.find(w => w._id === formData.customVenue.ward);
    const selectedDistrict = districts.find(d => d._id === formData.customVenue.district);
    const selectedProvince = provinces.find(p => p._id === formData.customVenue.province);
    
    if (selectedWard) parts.push(selectedWard.name);
    if (selectedDistrict) parts.push(selectedDistrict.name);
    if (selectedProvince) parts.push(selectedProvince.name);
    if (formData.customVenue.country) parts.push(formData.customVenue.country);
    
    return parts.join(', ');
  };

  const fullAddress = buildFullAddress();
  // Hiển thị map khi: chọn địa điểm phổ biến HOẶC (chọn "Khác" và có tỉnh/thành + quận/huyện + phường/xã + số nhà, đường)
  const hasValidAddress = (!!selectedVenue && !isCustomVenue) || 
    (isCustomVenue && formData.customVenue.province && formData.customVenue.district && 
     formData.customVenue.ward && formData.customVenue.street.trim());
  
  // Debug log (có thể xóa sau)
  useEffect(() => {
    if (hasValidAddress) {
      console.log('📍 Map should be visible:', { selectedVenueType, fullAddress, hasValidAddress });
    }
  }, [hasValidAddress, selectedVenueType, fullAddress]);

  return (
    <div className="create-event-form">
      {/* Main Content */}
      <div className="main-content-wrapper">
        {/* Step Indicator */}
        <div className="step-indicator">
          {/* Steps */}
          <div className="steps-container">
          {STEPS.map((step, index) => {
            const StepIcon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            const isClickable = currentStep > step.id;

            return (
              <React.Fragment key={step.id}>
                <div
                  className={`step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''} ${isClickable ? 'clickable' : ''}`}
                  onClick={() => isClickable && setCurrentStep(step.id)}
                >
                  {isCompleted ? (
                    <div className="step-check">
                      <Check size={14} />
                    </div>
                  ) : (
                    <div className="step-number">{step.id}</div>
                  )}
                  <span className="step-label">{step.label}</span>
                </div>
                {index < STEPS.length - 1 && (
                  <div className="step-separator">
                    <span className="separator-icon">&gt;</span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
          </div>
        </div>

        {/* Form Content */}
        <div className="event-form-content">
          {/* Validation Error Banner */}
          {validationError && (
            <div className="validation-error-banner">
              <div className="validation-error-content">
                <X size={20} className="validation-error-icon" />
                <span className="validation-error-text">{validationError}</span>
                <button
                  type="button"
                  className="validation-error-close"
                  onClick={() => setValidationError('')}
                  aria-label="Đóng thông báo"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
          )}
          <div className="step-content">
            {/* Step 1: Event Information */}
            {currentStep === 1 && (
              <>
                {/* Upload Images Section */}
                <div className="form-section">
                  <div className="section-header" data-field="coverImage">
                    <h2 className="section-title">
                      Upload hình ảnh <span className="required">*</span>
                    </h2>
                  </div>

                  <div className="image-upload-grid">
                    <div className="image-upload-box event-image-box" style={{ position: 'relative' }}>
                      {formData.eventImage ? (
                        <>
                          <label
                            htmlFor="event-image-input"
                            style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              cursor: 'pointer',
                              zIndex: 2,
                              pointerEvents: 'auto'
                            }}
                          />
                          <div className="image-preview" style={{ pointerEvents: 'none', zIndex: 1 }}>
                            <img 
                              src={eventImageUrl}
                              alt="Event" 
                              style={{ pointerEvents: 'none' }}
                              onLoad={() => console.log('Event image loaded successfully')}
                              onError={(e) => {
                                console.error('Error loading event image:', e);
                                console.log('Image src:', e.currentTarget.src);
                                console.log('FormData eventImage:', formData.eventImage);
                                console.log('eventImageUrl:', eventImageUrl);
                              }}
                            />
                            <button
                              type="button"
                              className="remove-image-btn"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleImageUpload('eventImage', null);
                              }}
                              style={{ pointerEvents: 'auto', zIndex: 100000 }}
                            >
                              <X size={16} />
                            </button>
                            <button
                              type="button"
                              className="change-image-overlay"
                              onClick={(e) => {
                                console.log('Change image button clicked');
                                e.preventDefault();
                                e.stopPropagation();
                                const input = document.getElementById('event-image-input') as HTMLInputElement;
                                if (input) {
                                  console.log('Triggering input click');
                                  input.click();
                                } else {
                                  console.error('Input not found: event-image-input');
                                }
                              }}
                              style={{ pointerEvents: 'auto', zIndex: 100000 }}
                            >
                              <Upload size={20} />
                              <span>Thay đổi</span>
                            </button>
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            id="event-image-input"
                            onChange={(e) => {
                              console.log('event-image-input onChange triggered');
                              const file = e.target.files?.[0] || null;
                              if (file) {
                                console.log('File selected for eventImage:', file.name, file.type, file.size);
                                handleImageUpload('eventImage', file);
                              }
                              // Reset input to allow selecting same file again
                              setTimeout(() => {
                                if (e.target) {
                                  (e.target as HTMLInputElement).value = '';
                                }
                              }, 100);
                            }}
                            style={{ 
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              opacity: 0,
                              cursor: 'pointer',
                              zIndex: 3,
                              pointerEvents: 'auto'
                            }}
                          />
                        </>
                      ) : (
                        <>
                          <label 
                            htmlFor="event-image-input"
                            className="image-upload-placeholder"
                            style={{ cursor: 'pointer', pointerEvents: 'auto' }}
                          >
                            <Upload size={32} />
                            <p>Thêm ảnh sự kiện để hiển thị ở các vị trí khác</p>
                            <p className="image-dimensions">(720x958)</p>
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            id="event-image-input"
                            onChange={(e) => {
                              console.log('event-image-input onChange triggered');
                              const file = e.target.files?.[0] || null;
                              if (file) {
                                console.log('File selected for eventImage:', file.name, file.type, file.size);
                                handleImageUpload('eventImage', file);
                              }
                              // Reset input to allow selecting same file again
                              setTimeout(() => {
                                if (e.target) {
                                  (e.target as HTMLInputElement).value = '';
                                }
                              }, 100);
                            }}
                            style={{ 
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              opacity: 0,
                              cursor: 'pointer',
                              zIndex: 1,
                              pointerEvents: 'auto'
                            }}
                          />
                        </>
                      )}
                    </div>

                    <div className="image-upload-box cover-image-box" style={{ position: 'relative' }}>
                      {formData.coverImage ? (
                        <>
                          <label
                            htmlFor="cover-image-input"
                            style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              cursor: 'pointer',
                              zIndex: 2,
                              pointerEvents: 'auto'
                            }}
                          />
                          <div className="image-preview" style={{ pointerEvents: 'none', zIndex: 1 }}>
                            <img 
                              src={coverImageUrl}
                              alt="Cover" 
                              style={{ pointerEvents: 'none' }}
                              onLoad={() => console.log('Cover image loaded successfully')}
                              onError={(e) => {
                                console.error('Error loading cover image:', e);
                                console.log('Image src:', e.currentTarget.src);
                                console.log('FormData coverImage:', formData.coverImage);
                                console.log('coverImageUrl:', coverImageUrl);
                              }}
                            />
                            <button
                              type="button"
                              className="remove-image-btn"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleImageUpload('coverImage', null);
                              }}
                              style={{ pointerEvents: 'auto', zIndex: 100000 }}
                            >
                              <X size={16} />
                            </button>
                            <button
                              type="button"
                              className="change-image-overlay"
                              onClick={(e) => {
                                console.log('Change image button clicked');
                                e.preventDefault();
                                e.stopPropagation();
                                const input = document.getElementById('cover-image-input') as HTMLInputElement;
                                if (input) {
                                  console.log('Triggering input click');
                                  input.click();
                                } else {
                                  console.error('Input not found: cover-image-input');
                                }
                              }}
                              style={{ pointerEvents: 'auto', zIndex: 100000 }}
                            >
                              <Upload size={20} />
                              <span>Thay đổi</span>
                            </button>
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            id="cover-image-input"
                            onChange={(e) => {
                              console.log('cover-image-input onChange triggered');
                              const file = e.target.files?.[0] || null;
                              if (file) {
                                console.log('File selected for coverImage:', file.name, file.type, file.size);
                                handleImageUpload('coverImage', file);
                              }
                              // Reset input to allow selecting same file again
                              setTimeout(() => {
                                if (e.target) {
                                  (e.target as HTMLInputElement).value = '';
                                }
                              }, 100);
                            }}
                            style={{ 
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              opacity: 0,
                              cursor: 'pointer',
                              zIndex: 3,
                              pointerEvents: 'auto'
                            }}
                          />
                        </>
                      ) : (
                        <>
                          <label 
                            htmlFor="cover-image-input"
                            className="image-upload-placeholder"
                            style={{ cursor: 'pointer', pointerEvents: 'auto' }}
                          >
                            <Upload size={32} />
                            <p>Thêm ảnh nền sự kiện</p>
                            <p className="image-dimensions">(1280x720)</p>
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            id="cover-image-input"
                            onChange={(e) => {
                              console.log('cover-image-input onChange triggered');
                              const file = e.target.files?.[0] || null;
                              if (file) {
                                console.log('File selected for coverImage:', file.name, file.type, file.size);
                                handleImageUpload('coverImage', file);
                              }
                              // Reset input to allow selecting same file again
                              setTimeout(() => {
                                if (e.target) {
                                  (e.target as HTMLInputElement).value = '';
                                }
                              }, 100);
                            }}
                            style={{ 
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              opacity: 0,
                              cursor: 'pointer',
                              zIndex: 1,
                              pointerEvents: 'auto'
                            }}
                          />
                        </>
                      )}
                    </div>
                  </div>
                  {errors.coverImage && <span className="error-message">{errors.coverImage}</span>}
                </div>

                {/* Event Address Section - Separate Card */}
                <div className="form-section">
                  <div className="section-header">
                    <h2 className="section-title">
                      <span className="required">*</span> Địa chỉ sự kiện
                    </h2>
                  </div>
                  <div className="form-group">
                    {/* Only offline events are supported */}
                  </div>

                  <>
                      {/* Dropdown chọn địa điểm phổ biến */}
                      <div className="form-group" style={{ marginTop: '1.5rem' }}>
                        <label className="form-label">
                          <span className="required">*</span> Địa điểm sự kiện
                        </label>
                        <select
                          className={`form-input ${errors.selectedVenueType ? 'error' : ''}`}
                          value={selectedVenueType}
                          onChange={(e) => {
                            const value = e.target.value;
                            setSelectedVenueType(value);
                            if (value === CUSTOM_VENUE_OPTION) {
                              setVenueName('');
                              handleInputChange('venue', '');
                            } else if (value) {
                              handleInputChange('venue', value);
                            } else {
                              handleInputChange('venue', '');
                            }
                            if (errors.selectedVenueType) {
                              setErrors(prev => ({ ...prev, selectedVenueType: '' }));
                            }
                            if (errors.venueName) {
                              setErrors(prev => ({ ...prev, venueName: '' }));
                            }
                          }}
                        >
                          <option value="">Chọn địa điểm sự kiện</option>
                          {venueOptions.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.label}
                            </option>
                          ))}
                          <option value={CUSTOM_VENUE_OPTION}>Khác (nhập địa điểm mới)</option>
                        </select>
                        {errors.selectedVenueType && <span className="error-message">{errors.selectedVenueType}</span>}
                      </div>

                      {selectedVenue && !isCustomVenue && (
                        <div className="selected-venue-summary">
                          <p><strong>{selectedVenue.name}</strong></p>
                          <p>{formatVenueAddress(selectedVenue) || 'Địa chỉ đang cập nhật'}</p>
                          {selectedVenue.mapUrl && (
                            <a href={selectedVenue.mapUrl} target="_blank" rel="noopener noreferrer">
                              Xem bản đồ
                            </a>
                          )}
                        </div>
                      )}

                      {/* Chỉ hiển thị các trường nhập khi chọn "Khác" */}
                      {isCustomVenue && (
                        <>
                          {/* Venue Name - Separate Card */}
                          <div className="form-group" style={{ marginTop: '1.5rem' }}>
                            <label className="form-label">
                              <span className="required">*</span> Tên địa điểm
                            </label>
                            <div className="input-with-counter">
                              <input
                                type="text"
                                className={`form-input ${errors.venueName ? 'error' : ''}`}
                                value={venueName}
                                onChange={(e) => {
                                  setVenueName(e.target.value);
                                  if (errors.venueName) {
                                    setErrors(prev => ({ ...prev, venueName: '' }));
                                  }
                                }}
                                placeholder="Tên địa điểm"
                                maxLength={80}
                              />
                              <span className="char-counter">{venueName.length} / 80</span>
                            </div>
                            {errors.venueName && <span className="error-message">{errors.venueName}</span>}
                          </div>

                          {/* Address Grid - Separate Card */}
                          <div className="address-grid" style={{ marginTop: '1.5rem' }}>
                        <div className="address-row">
                          <div className="address-field">
                            <label className="form-label">
                              <span className="required">*</span> Tỉnh/Thành
                            </label>
                            <select
                              className={`form-input ${errors['customVenue.province'] ? 'error' : ''}`}
                              value={formData.customVenue.province}
                              onChange={(e) => {
                                handleInputChange('customVenue', {
                                  ...formData.customVenue,
                                  province: e.target.value,
                                  district: '',
                                  ward: ''
                                });
                                if (errors['customVenue.province']) {
                                  setErrors(prev => ({ ...prev, 'customVenue.province': '' }));
                                }
                              }}
                              disabled={loadingLocations}
                            >
                              <option value="">Chọn tỉnh/thành phố</option>
                              {provinces.map(province => (
                                <option key={province._id} value={province._id}>
                                  {province.name}
                                </option>
                              ))}
                            </select>
                            {errors['customVenue.province'] && <span className="error-message">{errors['customVenue.province']}</span>}
                          </div>
                          <div className="address-field">
                            <label className="form-label">
                              <span className="required">*</span> Quận/Huyện
                            </label>
                            <select
                              className={`form-input ${errors['customVenue.district'] ? 'error' : ''}`}
                              value={formData.customVenue.district}
                              onChange={(e) => {
                                handleInputChange('customVenue', {
                                  ...formData.customVenue,
                                  district: e.target.value,
                                  ward: ''
                                });
                                if (errors['customVenue.district']) {
                                  setErrors(prev => ({ ...prev, 'customVenue.district': '' }));
                                }
                              }}
                              disabled={!formData.customVenue.province || loadingLocations}
                            >
                              <option value="">Chọn quận/huyện</option>
                              {districts.map(district => (
                                <option key={district._id} value={district._id}>
                                  {district.name}
                                </option>
                              ))}
                            </select>
                            {errors['customVenue.district'] && <span className="error-message">{errors['customVenue.district']}</span>}
                          </div>
                        </div>
                        <div className="address-row">
                          <div className="address-field">
                            <label className="form-label">
                              <span className="required">*</span> Phường/Xã
                            </label>
                            <select
                              className={`form-input ${errors['customVenue.ward'] ? 'error' : ''}`}
                              value={formData.customVenue.ward}
                              onChange={(e) => {
                                handleInputChange('customVenue', {
                                  ...formData.customVenue,
                                  ward: e.target.value
                                });
                                if (errors['customVenue.ward']) {
                                  setErrors(prev => ({ ...prev, 'customVenue.ward': '' }));
                                }
                              }}
                              disabled={!formData.customVenue.district || loadingLocations}
                            >
                              <option value="">Chọn phường/xã</option>
                              {wards.map(ward => (
                                <option key={ward._id} value={ward._id}>
                                  {ward.name}
                                </option>
                              ))}
                            </select>
                            {errors['customVenue.ward'] && <span className="error-message">{errors['customVenue.ward']}</span>}
                          </div>
                          <div className="address-field">
                            <label className="form-label">
                              <span className="required">*</span> Số nhà, đường
                            </label>
                            <div className="input-with-counter">
                              <input
                                type="text"
                                className={`form-input ${errors['customVenue.street'] ? 'error' : ''}`}
                                value={formData.customVenue.street}
                                onChange={(e) => {
                                  handleInputChange('customVenue', {
                                  ...formData.customVenue,
                                  street: e.target.value,
                                  });
                                  if (errors['customVenue.street']) {
                                    setErrors(prev => ({ ...prev, 'customVenue.street': '' }));
                                  }
                                }}
                                placeholder="Số nhà, đường"
                                maxLength={80}
                              />
                              <span className="char-counter">{formData.customVenue.street.length} / 80</span>
                            </div>
                            {errors['customVenue.street'] && <span className="error-message">{errors['customVenue.street']}</span>}
                          </div>
                        </div>
                          </div>
                        </>
                      )}

                      {/* Google Map - Hiển thị cho cả địa điểm phổ biến và địa chỉ tùy chỉnh */}
                      {hasValidAddress && (
                        <div className="form-group" style={{ marginTop: '1.5rem' }}>
                          <label className="form-label">Bản đồ địa điểm</label>
                          <GoogleMap 
                            address={fullAddress}
                            height="400px"
                            className="event-address-map"
                          />
                        </div>
                      )}
                  </>
                </div>

                {/* Event Type - Separate Card */}
                <div className="form-section">
                  <div className="section-header">
                    <h2 className="section-title">
                      <span className="required">*</span> Thể loại sự kiện
                    </h2>
                  </div>
                  <div className="form-group" data-field="eventType">
                    <label className="form-label" style={{ display: 'none' }}>
                      Thể loại sự kiện
                    </label>
                    <select
                      className={`form-input ${errors.eventType ? 'error' : ''}`}
                      value={formData.eventType}
                      onChange={(e) => handleInputChange('eventType', e.target.value)}
                      data-field="eventType"
                    >
                      <option value="">Vui lòng chọn</option>
                      {eventTypes.map((type) => {
                        // Sử dụng _id hoặc id (hỗ trợ cả 2)
                        const typeId = type._id || type.id || '';
                        return (
                          <option key={typeId} value={typeId}>
                            {type.name}
                          </option>
                        );
                      })}
                    </select>
                    {errors.eventType && <span className="error-message">{errors.eventType}</span>}
                  </div>
                </div>

                {/* Event Name and Information - Combined Section */}
                <div className="form-section">
                  <div className="section-header">
                    <h2 className="section-title">
                      <span className="required">*</span> Tên sự kiện
                    </h2>
                  </div>
                  <div className="form-group" data-field="name">
                    <label className="form-label" style={{ display: 'none' }}>
                      Tên sự kiện
                    </label>
                    <div className="input-with-counter">
                      <input
                        type="text"
                        className={`form-input ${errors.name ? 'error' : ''}`}
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        placeholder="Nhập tên sự kiện"
                        maxLength={100}
                        data-field="name"
                      />
                      <span className="char-counter">{formData.name.length} / 100</span>
                    </div>
                    {errors.name && <span className="error-message">{errors.name}</span>}
                  </div>

                  <div className="section-header" style={{ marginTop: '2rem', marginBottom: '1.5rem' }}>
                    <h2 className="section-title">
                      <span className="required">*</span> Thông tin sự kiện
                    </h2>
                  </div>
                  <div className="form-group">
                    <label className="form-label" style={{ display: 'none' }}>
                      Thông tin sự kiện
                    </label>
                    <RichTextEditor
                      value={descriptionHtml || formData.description}
                      onChange={(html) => {
                        setDescriptionHtml(html);
                        // Extract plain text for description field
                        const tempDiv = document.createElement('div');
                        tempDiv.innerHTML = html;
                        handleInputChange('description', tempDiv.textContent || '');
                      }}
                    />
                  </div>
                </div>

                {/* Organizer Section */}
                <div className="form-section organizer-section">
                  <div className="organizer-logo-upload" data-field="organizer.logo">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden-input"
                      id="organizer-logo-input"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          handleInputChange('organizer.logo', file);
                          if (errors['organizer.logo']) {
                            setErrors(prev => ({ ...prev, 'organizer.logo': '' }));
                          }
                        }
                      }}
                    />
                    {formData.organizer.logo ? (
                      <div className="organizer-logo-preview">
                        <img 
                          src={
                            formData.organizer.logo instanceof File
                              ? URL.createObjectURL(formData.organizer.logo)
                              : formData.organizer.logo
                          } 
                          alt="Organizer Logo" 
                        />
                        <button
                          type="button"
                          className="remove-image-btn"
                          onClick={() => handleInputChange('organizer.logo', null)}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <label htmlFor="organizer-logo-input" className={`organizer-logo-placeholder ${errors['organizer.logo'] ? 'error' : ''}`}>
                        <Building2 size={32} />
                        <span>Thêm logo ban tổ chức</span>
                        <span className="image-dimensions">(275x275)</span>
                      </label>
                    )}
                    {errors['organizer.logo'] && <span className="error-message">{errors['organizer.logo']}</span>}
                  </div>
                  <div className="organizer-details">
                    <div className="form-group">
                      <label className="form-label">
                        <span className="required">*</span> Tên ban tổ chức
                      </label>
                      <div className="input-with-counter">
                        <input
                          type="text"
                          className="form-input"
                          value={formData.organizer.name}
                          onChange={(e) => handleInputChange('organizer.name', e.target.value)}
                          placeholder="Tên ban tổ chức"
                          maxLength={80}
                          data-field="organizer.name"
                        />
                        <span className="char-counter">{formData.organizer.name.length}/80</span>
                      </div>
                      {errors['organizer.name'] && <span className="error-message">{errors['organizer.name']}</span>}
                    </div>
                    <div className="form-group">
                      <label className="form-label">
                        <span className="required">*</span> Thông tin ban tổ chức
                      </label>
                      <div className="input-with-counter">
                        <textarea
                          className="form-input"
                          value={formData.organizer.description}
                          onChange={(e) => handleInputChange('organizer.description', e.target.value)}
                          placeholder="Thông tin ban tổ chức"
                          rows={6}
                          maxLength={500}
                          data-field="organizer.description"
                        />
                        <span className="char-counter">{formData.organizer.description.length}/500</span>
                      </div>
                      {errors['organizer.description'] && <span className="error-message">{errors['organizer.description']}</span>}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Step 2: Time & Tickets */}
            {currentStep === 2 && (
              <div className="form-section time-ticket-section">
                <div className="step-header-with-filter">
                  <h2 className="step-title">Thời Gian</h2>
                </div>

                {/* Main Red Border Container */}
                <div className={`event-date-red-border-container ${
                  formData.startTime && 
                  formData.endTime && 
                  formData.ticketTypes.length > 0 &&
                  formData.ticketTypes.every(ticket => ticket.name && ticket.name.trim() !== '')
                    ? 'valid' 
                    : ''
                } ${isEventDateCollapsed ? 'collapsed' : ''}`}>
                  {/* Event Date Section Header */}
                  <div 
                    className="event-date-section-header"
                    onClick={() => setIsEventDateCollapsed(!isEventDateCollapsed)}
                    style={{ cursor: 'pointer' }}
                  >
                    {isEventDateCollapsed ? (
                      <>
                        <ChevronDown size={18} />
                        {formData.startTime ? (() => {
                          const date = new Date(formData.startTime);
                          const day = String(date.getDate()).padStart(2, '0');
                          const month = String(date.getMonth() + 1).padStart(2, '0');
                          const year = date.getFullYear();
                          const hours = String(date.getHours()).padStart(2, '0');
                          const minutes = String(date.getMinutes()).padStart(2, '0');
                          return (
                            <div className="event-date-collapsed-info">
                              <div className="event-date-collapsed-time">
                                {day}-{month}-{year} - {hours}:{minutes}
                              </div>
                              <div className="event-date-collapsed-tickets">
                                {formData.ticketTypes.length} Loại vé
                              </div>
                            </div>
                          );
                        })() : (
                          <span>Ngày sự kiện</span>
                        )}
                        <MoreVertical size={18} className="event-date-more-icon" />
                      </>
                    ) : (
                      <>
                        <ChevronUp size={18} />
                        <span>Ngày sự kiện</span>
                        <button
                          type="button"
                          className="close-event-date-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            // Clear event dates
                            setFormData(prev => ({
                              ...prev,
                              startTime: '',
                              endTime: '',
                              eventDates: [],
                            }));
                          }}
                        >
                          <X size={18} />
                        </button>
                      </>
                    )}
                  </div>

                  {!isEventDateCollapsed && (
                    <>
                      {/* Event Date Section */}
                      <div className="event-date-section-container">
                        <div className="event-date-content">
                          <div className="date-time-row">
                            <DateTimePicker
                              value={formData.startTime}
                              onChange={(value) => handleInputChange('startTime', value)}
                              label="Thời gian bắt đầu"
                              error={errors.startTime}
                            />
                            <DateTimePicker
                              value={formData.endTime}
                              onChange={(value) => {
                                // Validate that endTime is after startTime and at least 30 minutes apart
                                if (formData.startTime && value) {
                                  const startDate = new Date(formData.startTime);
                                  const endDate = new Date(value);
                                  const timeDiff = endDate.getTime() - startDate.getTime();
                                  const minutesDiff = timeDiff / (1000 * 60); // Convert to minutes
                                  
                                  if (endDate <= startDate) {
                                    setErrors(prev => ({ ...prev, endTime: 'Thời gian kết thúc phải sau thời gian bắt đầu' }));
                                    return;
                                  } else if (minutesDiff < 30) {
                                    setErrors(prev => ({ ...prev, endTime: 'Thời gian kết thúc phải cách thời gian bắt đầu ít nhất 30 phút' }));
                                    return;
                                  }
                                }
                                handleInputChange('endTime', value);
                              }}
                              label="Thời gian kết thúc"
                              error={errors.endTime}
                              minDate={formData.startTime ? (() => {
                                // Set minDate to startTime + 30 minutes to ensure endTime is at least 30 minutes after startTime
                                const minDate = new Date(formData.startTime);
                                minDate.setMinutes(minDate.getMinutes() + 30);
                                return minDate;
                              })() : undefined}
                            />
                          </div>
                          
                          {/* Thời gian bán vé */}
                          <div className="date-time-row">
                            <DateTimePicker
                              value={formData.saleStartTime}
                              onChange={(value) => {
                                handleInputChange('saleStartTime', value);
                                // If saleEndTime exists and becomes invalid, clear it
                                if (formData.saleEndTime && value) {
                                  const saleStartDate = new Date(value);
                                  const saleEndDate = new Date(formData.saleEndTime);
                                  if (saleEndDate <= saleStartDate) {
                                    handleInputChange('saleEndTime', '');
                                    setErrors(prev => ({ ...prev, saleEndTime: '' }));
                                  }
                                }
                              }}
                              label="Thời gian bắt đầu bán vé"
                              error={errors.saleStartTime}
                              minDate={new Date()}
                              maxDate={formData.startTime ? (() => {
                                const maxDate = new Date(formData.startTime);
                                maxDate.setMinutes(maxDate.getMinutes() - 1); // Allow up to 1 minute before event start
                                return maxDate;
                              })() : undefined}
                            />
                            <DateTimePicker
                              value={formData.saleEndTime}
                              onChange={(value) => {
                                // Validate that saleEndTime is after saleStartTime
                                if (formData.saleStartTime && value) {
                                  const startDate = new Date(formData.saleStartTime);
                                  const endDate = new Date(value);
                                  
                                  if (endDate <= startDate) {
                                    setErrors(prev => ({ ...prev, saleEndTime: 'Thời gian kết thúc bán vé phải sau thời gian bắt đầu bán vé' }));
                                    return;
                                  }
                                  
                                  // Validate that saleEndTime is before event startTime
                                  if (formData.startTime) {
                                    const eventStartDate = new Date(formData.startTime);
                                    if (endDate >= eventStartDate) {
                                      setErrors(prev => ({ ...prev, saleEndTime: 'Thời gian kết thúc bán vé phải trước thời gian bắt đầu sự kiện' }));
                                      return;
                                    }
                                  }
                                }
                                handleInputChange('saleEndTime', value);
                              }}
                              label="Thời gian kết thúc bán vé"
                              error={errors.saleEndTime}
                              minDate={formData.saleStartTime ? (() => {
                                const minDate = new Date(formData.saleStartTime);
                                minDate.setMinutes(minDate.getMinutes() + 1);
                                return minDate;
                              })() : new Date()}
                              maxDate={formData.startTime ? (() => {
                                const maxDate = new Date(formData.startTime);
                                maxDate.setMinutes(maxDate.getMinutes() - 1); // Allow up to 1 minute before event start
                                return maxDate;
                              })() : undefined}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Ticket Types Section inside Red Border */}
                      <div className="ticket-types-main-section">
                    <label className="form-label ticket-type-main-label">
                      <span className="required">*</span> Loại vé
                    </label>
                    
                    {/* Ticket Type Items */}
                    {formData.ticketTypes.map((ticket, index) => (
                      <div key={ticket.id || index} className="ticket-type-item-gray">
                        <div className="ticket-type-info">
                          <List size={18} />
                          <Ticket size={18} />
                          <span className="ticket-type-name">{ticket.name}</span>
                        </div>
                        <div className="ticket-type-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="ticket-edit-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              // Clear event date index to ensure we're editing global ticket
                              (window as any).__currentEventDateIndex = undefined;
                              setEditingTicket(ticket);
                              setEditingTicketIndex(index);
                              setTicketModalOpen(true);
                            }}
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            type="button"
                            className="ticket-delete-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveTicket(index);
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}

                        {/* Add Ticket Button */}
                        <button
                          type="button"
                          className="btn-create-ticket-main"
                          onClick={handleAddTicket}
                          disabled={!formData.startTime || !formData.endTime}
                        >
                          <Plus size={18} />
                          Tạo loại vé mới
                        </button>
                      </div>
                    </>
                  )}
                </div>

              </div>
            )}

            {/* Step 4: Tickets - OLD - TO BE REMOVED */}
            {false && currentStep === 4 && (
              <div className="form-section ticket-types-section">
                <div className="section-header">
                  <h2 className="section-title">Loại vé</h2>
                </div>

                <button
                  type="button"
                  className="btn-create-ticket"
                  onClick={handleAddTicket}
                >
                  <Plus size={20} />
                  Thêm loại vé
                </button>
                {errors.ticketTypes && <span className="error-message">{errors.ticketTypes}</span>}

                <div className="ticket-list">
                  {formData.ticketTypes.map((ticket, index) => (
                    <div key={ticket.id || index} className="ticket-item">
                      <div className="ticket-info">
                        <Ticket size={20} />
                        <div>
                          <div style={{ fontWeight: 600, color: '#fff' }}>{ticket.name}</div>
                          <div style={{ fontSize: '0.9rem', color: '#aaa', marginTop: '0.25rem' }}>
                            {ticket.isFree ? 'Miễn phí' : `${ticket.price.toLocaleString('vi-VN')} VND`} • {ticket.quantity} vé
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          className="ticket-actions-btn"
                          onClick={() => handleEditTicket(index)}
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          type="button"
                          className="ticket-actions-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveTicket(index);
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Form Actions */}
        <div className="form-actions">
          {currentStep > 1 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={handlePrevious}
              disabled={loading}
            >
              Quay lại
            </button>
          )}
          {currentStep < STEPS.length ? (
            <button
              type="button"
              className="btn-primary"
              onClick={handleNext}
              disabled={loading}
            >
              {currentStep === STEPS.length ? (loading ? 'Đang tạo...' : 'Tạo sự kiện') : 'Tiếp tục'}
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary"
              onClick={handleSubmit}
              disabled={loading}
            >
              {loading ? 'Đang xử lý' : 'Tạo sự kiện'}
            </button>
          )}
        </div>
      </div>


      {/* Showtime Modal */}
      <ShowtimeModal
        isOpen={showtimeModalOpen}
        onClose={() => {
          setShowtimeModalOpen(false);
          setEditingShowtime(null);
          setEditingShowtimeIndex(null);
          setEditingEventDateIndex(null);
        }}
        showtime={editingShowtime}
        onSave={handleSaveShowtime}
        eventStartTime={
          editingEventDateIndex !== null && formData.eventDates[editingEventDateIndex]
            ? formData.eventDates[editingEventDateIndex].startTime
            : formData.startTime
        }
        eventEndTime={
          editingEventDateIndex !== null && formData.eventDates[editingEventDateIndex]
            ? formData.eventDates[editingEventDateIndex].endTime
            : formData.endTime
        }
        availableTicketTypes={formData.ticketTypes}
        onAddTicket={() => {
          setShouldReopenShowtimeModal(true);
          setShowtimeModalOpen(false);
          handleAddTicket();
        }}
      />

      {/* Ticket Modal */}
      <TicketModal
        isOpen={ticketModalOpen}
        onClose={() => {
          setTicketModalOpen(false);
          setEditingTicket(null);
          setEditingTicketIndex(null);
          (window as any).__currentEventDateIndex = undefined;
        }}
        ticket={editingTicket}
        onSave={handleSaveTicket}
      />

      {/* Success Modal - Create Event */}
      {successModalOpen && (
        <div 
          className="success-modal-overlay"
          onClick={(e) => {
            // Don't close on overlay click - user must choose an action
            e.stopPropagation();
          }}
        >
          <div 
            className="success-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="success-modal-content">
              {/* Success Icon */}
              <div className="success-icon-circle">
                <Check size={48} className="success-check-icon" />
              </div>
              
              {/* Title */}
              <h2 className="success-modal-title">Tạo sự kiện thành công</h2>
              
              {/* Message */}
              <p className="success-modal-message">
                Sự kiện của bạn đã được tạo thành công và đang chờ phê duyệt từ admin. Bạn có thể xem chi tiết sự kiện trong mục Quản lý sự kiện.
              </p>
              
              {/* Action Buttons */}
              <div className="success-modal-actions">
                <button
                  type="button"
                  className="btn-view-details"
                  onClick={handleViewEventDetails}
                >
                  Xem chi tiết sự kiện
                </button>
                <button
                  type="button"
                  className="btn-create-new"
                  onClick={handleCreateNewEvent}
                >
                  Tạo sự kiện mới
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Success Modal */}
      {editSuccessModalOpen && (
        <div 
          className="success-modal-overlay"
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <div 
            className="success-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="success-modal-content">
              {/* Success Icon */}
              <div className="success-icon-circle">
                <Check size={48} className="success-check-icon" />
              </div>
              
              {/* Title */}
              <h2 className="success-modal-title">Sửa thành công</h2>
              
              {/* Message */}
              <p className="success-modal-message">
                Thông tin sự kiện của bạn đã được cập nhật thành công và đang chờ phê duyệt lại từ admin.
              </p>
              
              {/* Action Buttons */}
              <div className="success-modal-actions">
                <button
                  type="button"
                  className="btn-view-details"
                  onClick={() => {
                    setEditSuccessModalOpen(false);
                    // Check if we're in edit modal, close it instead of navigating
                    if ((window as any).__editModalClose) {
                      (window as any).__editModalClose();
                    } else {
                      navigate('/dashboard/events?status=pending');
                    }
                  }}
                >
                  Quay lại danh sách
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save Draft Confirmation Modal - For New Event */}
      {showSaveDraftModal && (
        <div 
          className="save-draft-modal-overlay"
          onClick={(e) => {
            e.stopPropagation();
            handleCancelLeave();
          }}
        >
          <div 
            className="save-draft-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="save-draft-modal-content">
              {/* Icon */}
              <div className="save-draft-icon">
                <FileText size={40} />
              </div>
              
              {/* Title */}
              <h2 className="save-draft-title">Bạn có muốn tiếp tục tạo sự kiện không?</h2>
              
              {/* Message */}
              <p className="save-draft-message">
                Bạn đang có thay đổi chưa lưu. Bạn có muốn tiếp tục tạo sự kiện không?
              </p>
              
              {/* Action Buttons */}
              <div className="save-draft-actions">
                <div className="save-draft-actions-group">
                  <button
                    type="button"
                    className="save-draft-btn continue-btn"
                    onClick={handleCancelLeave}
                  >
                    Tiếp tục
                  </button>
                  <button
                    type="button"
                    className="save-draft-btn leave-btn"
                    onClick={handleLeaveWithoutSaving}
                  >
                    Không
                  </button>
                </div>
                <button
                  type="button"
                  className="save-draft-btn save-btn"
                  onClick={handleSaveDraftAndLeave}
                >
                  Lưu vào nháp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
