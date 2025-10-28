import React from "react";

export interface Venue {
  id: number;
  name: string;
  address: string;
  lat: string;
  lng: string;
}

interface VenueSelectorProps {
  venues: Venue[];
  selectedVenueId?: number | null;
  onSelect: (venue: Venue) => void;
}

const VenueSelector: React.FC<VenueSelectorProps> = ({
  venues,
  selectedVenueId,
  onSelect,
}) => {
  return (
    <div className="venue-selector">
      <label>Chọn địa điểm:</label>
      <select
        value={selectedVenueId ?? ""}
        onChange={(e) => {
          const selected = venues.find((v) => v.id === Number(e.target.value));
          if (selected) onSelect(selected);
        }}
      >
        <option value="">-- Chưa chọn --</option>
        {venues.map((venue) => (
          <option key={venue.id} value={venue.id}>
            {venue.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default VenueSelector;
