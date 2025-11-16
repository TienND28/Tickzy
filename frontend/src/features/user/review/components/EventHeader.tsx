import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { EventData } from '../EventReviewDetailPage';
import './EventHeader.scss';

interface EventHeaderProps {
  event: EventData;
}

const EventHeader: React.FC<EventHeaderProps> = ({ event }) => {
  return (
    <div className="event-header-review">
      <div className="event-cover">
        <img src={event.cover} alt={event.title} />
        <div className="cover-overlay" />
      </div>
      
      <div className="event-info">
        <div className="organizer-info">
          <img src={event.organizer.logo} alt={event.organizer.name} className="organizer-logo" />
          <span className="organizer-name">{event.organizer.name}</span>
        </div>
        
        <h1 className="event-title">{event.title}</h1>
        
        <div className="event-meta">
          <div className="meta-item">
            <Calendar size={18} />
            <span>{event.date}</span>
          </div>
          <div className="meta-item">
            <MapPin size={18} />
            <span>{event.venue}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventHeader;
