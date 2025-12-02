import type { Request, Response, NextFunction } from 'express';

/**
 * Middleware để parse FormData với nested objects
 * Multer parse FormData và đưa text fields vào req.body
 * Nếu multer parse thành flat keys như "ticketTypes[0][name]", cần transform thành nested structure
 * Nếu đã parse thành nested structure, chỉ cần đảm bảo types đúng
 */
export const parseFormData = (req: Request, res: Response, next: NextFunction) => {
  // Debug: Log raw body trước khi parse
  console.log('🔍 [parseFormData] Raw req.body keys:', Object.keys(req.body));
  console.log('🔍 [parseFormData] Raw req.body sample:', JSON.stringify(req.body, null, 2).substring(0, 500));
  
  if (req.body && typeof req.body === 'object') {
    // Parse ticketTypes array
    // Kiểm tra nếu có flat keys như "ticketTypes[0][name]"
    const ticketTypesFlatKeys = Object.keys(req.body).filter(key => key.startsWith('ticketTypes[') && key.includes(']['));
    if (ticketTypesFlatKeys.length > 0) {
      // Parse từ flat keys: ticketTypes[0][name] -> { index: 0, field: 'name', value: ... }
      const ticketTypesMap = new Map<number, any>();
      
      ticketTypesFlatKeys.forEach(key => {
        const match = key.match(/^ticketTypes\[(\d+)\]\[(\w+)\]$/);
        if (match) {
          const index = parseInt(match[1], 10);
          const field = match[2];
          
          if (!ticketTypesMap.has(index)) {
            ticketTypesMap.set(index, {});
          }
          
          const ticket = ticketTypesMap.get(index);
          ticket[field] = req.body[key];
          delete req.body[key]; // Xóa key cũ
        }
      });
      
      // Convert map thành array và transform types
      const ticketTypes = Array.from(ticketTypesMap.entries())
        .sort(([a], [b]) => a - b)
        .map(([_, ticket]) => ({
          name: ticket.name || '',
          price: typeof ticket.price === 'string' ? parseFloat(ticket.price) : (ticket.price || 0),
          quantity: typeof ticket.quantity === 'string' ? parseInt(ticket.quantity, 10) : (ticket.quantity || 0),
        }));
      
      req.body.ticketTypes = ticketTypes;
    } else if (req.body.ticketTypes) {
      // Đã được parse thành nested structure, chỉ cần transform types
      if (Array.isArray(req.body.ticketTypes)) {
        req.body.ticketTypes = req.body.ticketTypes.map((ticket: any) => ({
          name: ticket.name || '',
          price: typeof ticket.price === 'string' ? parseFloat(ticket.price) : (ticket.price || 0),
          quantity: typeof ticket.quantity === 'string' ? parseInt(ticket.quantity, 10) : (ticket.quantity || 0),
        }));
      } else if (typeof req.body.ticketTypes === 'object') {
        // Nếu là object với numeric keys, convert thành array
        const ticketTypes: any[] = [];
        const ticketTypesObj = req.body.ticketTypes as any;
        const indices = Object.keys(ticketTypesObj)
          .map(key => parseInt(key, 10))
          .filter(num => !isNaN(num))
          .sort((a, b) => a - b);
        
        indices.forEach(index => {
          if (ticketTypesObj[index] && typeof ticketTypesObj[index] === 'object') {
            const ticket = ticketTypesObj[index];
            ticketTypes.push({
              name: ticket.name || '',
              price: typeof ticket.price === 'string' ? parseFloat(ticket.price) : (ticket.price || 0),
              quantity: typeof ticket.quantity === 'string' ? parseInt(ticket.quantity, 10) : (ticket.quantity || 0),
            });
          }
        });
        
        req.body.ticketTypes = ticketTypes;
      }
    }
    
    // Parse organizer object
    // Kiểm tra nếu có flat keys như "organizer[name]"
    const organizerFlatKeys = Object.keys(req.body).filter(key => key.startsWith('organizer[') && !key.includes(']['));
    if (organizerFlatKeys.length > 0) {
      const organizer: any = {};
      
      organizerFlatKeys.forEach(key => {
        const match = key.match(/^organizer\[(\w+)\]$/);
        if (match) {
          const field = match[1];
          organizer[field] = req.body[key];
          delete req.body[key]; // Xóa key cũ
        }
      });
      
      req.body.organizer = {
        name: organizer.name || '',
        description: organizer.description || '',
        logo: organizer.logo || req.body.organizerLogo || '', // Ưu tiên logo từ cloudinaryUpload
      };
    } else if (req.body.organizer && typeof req.body.organizer === 'object') {
      // Đã được parse thành nested structure
      const organizer = req.body.organizer as any;
      req.body.organizer = {
        name: organizer.name || '',
        description: organizer.description || '',
        logo: organizer.logo || req.body.organizerLogo || '',
      };
    }
    
    // Parse customVenue object
    // Kiểm tra nếu có flat keys như "customVenue[country]"
    const customVenueFlatKeys = Object.keys(req.body).filter(key => key.startsWith('customVenue[') && !key.includes(']['));
    if (customVenueFlatKeys.length > 0) {
      const customVenue: any = {};
      
      customVenueFlatKeys.forEach(key => {
        const match = key.match(/^customVenue\[(\w+)\]$/);
        if (match) {
          const field = match[1];
          customVenue[field] = req.body[key];
          delete req.body[key]; // Xóa key cũ
        }
      });
      
      req.body.customVenue = {
        country: customVenue.country || '',
        province: customVenue.province || '',
        district: customVenue.district || '',
        ward: customVenue.ward || '',
        street: customVenue.street || '',
        mapUrl: customVenue.mapUrl || undefined,
        coordinates: customVenue.coordinates || undefined,
      };
    } else if (req.body.customVenue && typeof req.body.customVenue === 'object') {
      // Đã được parse thành nested structure
      const customVenue = req.body.customVenue as any;
      req.body.customVenue = {
        country: customVenue.country || '',
        province: customVenue.province || '',
        district: customVenue.district || '',
        ward: customVenue.ward || '',
        street: customVenue.street || '',
        mapUrl: customVenue.mapUrl || undefined,
        coordinates: customVenue.coordinates || undefined,
      };
    }
    
    // Parse dates - convert string to Date nếu cần
    if (req.body.startTime && typeof req.body.startTime === 'string') {
      req.body.startTime = new Date(req.body.startTime);
    }
    if (req.body.endTime && typeof req.body.endTime === 'string') {
      req.body.endTime = new Date(req.body.endTime);
    }
    if (req.body.ticketSaleStartDate && typeof req.body.ticketSaleStartDate === 'string') {
      req.body.ticketSaleStartDate = new Date(req.body.ticketSaleStartDate);
    }
    if (req.body.ticketSaleEndDate && typeof req.body.ticketSaleEndDate === 'string') {
      req.body.ticketSaleEndDate = new Date(req.body.ticketSaleEndDate);
    }
  }
  
  // Debug: Log parsed body sau khi transform
  console.log('✅ [parseFormData] Parsed req.body keys:', Object.keys(req.body));
  console.log('✅ [parseFormData] ticketTypes:', req.body.ticketTypes);
  console.log('✅ [parseFormData] organizer:', req.body.organizer);
  
  next();
};

