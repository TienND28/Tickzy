// Dữ liệu địa chỉ Việt Nam - Tỉnh/Thành phố, Quận/Huyện, Phường/Xã

export interface AddressData {
  province: string;
  districts: {
    district: string;
    wards: string[];
  }[];
}

export const vietnamAddresses: AddressData[] = [
  {
    province: 'Hà Nội',
    districts: [
      {
        district: 'Ba Đình',
        wards: [
          'Phúc Xá', 'Trúc Bạch', 'Vĩnh Phúc', 'Cống Vị', 'Liễu Giai',
          'Nguyễn Trung Trực', 'Quán Thánh', 'Ngọc Hà', 'Điện Biên', 'Đội Cấn',
          'Ngọc Khánh', 'Kim Mã', 'Giảng Võ', 'Thành Công'
        ]
      },
      {
        district: 'Hoàn Kiếm',
        wards: [
          'Phúc Tân', 'Đồng Xuân', 'Hàng Mã', 'Hàng Buồm', 'Hàng Đào',
          'Hàng Bồ', 'Cửa Đông', 'Lý Thái Tổ', 'Hàng Bạc', 'Hàng Gai',
          'Chương Dương', 'Hàng Trống', 'Cửa Nam', 'Hàng Bông', 'Lý Thường Kiệt',
          'Phan Chu Trinh', 'Hàng Bài'
        ]
      },
      {
        district: 'Tây Hồ',
        wards: [
          'Phú Thượng', 'Nhật Tân', 'Tứ Liên', 'Quảng An', 'Xuân La',
          'Yên Phụ', 'Bưởi', 'Thụy Khuê'
        ]
      },
      {
        district: 'Long Biên',
        wards: [
          'Thượng Thanh', 'Ngọc Thụy', 'Giang Biên', 'Đức Giang', 'Việt Hưng',
          'Gia Thụy', 'Ngọc Lâm', 'Phúc Lợi', 'Bồ Đề', 'Sài Đồng',
          'Long Biên', 'Thạch Bàn', 'Phúc Đồng', 'Cự Khối'
        ]
      },
      {
        district: 'Cầu Giấy',
        wards: [
          'Nghĩa Đô', 'Nghĩa Tân', 'Mai Dịch', 'Dịch Vọng', 'Dịch Vọng Hậu',
          'Quan Hoa', 'Yên Hòa', 'Trung Hòa'
        ]
      },
      {
        district: 'Đống Đa',
        wards: [
          'Cát Linh', 'Văn Miếu', 'Quốc Tử Giám', 'Láng Thượng', 'Ô Chợ Dừa',
          'Văn Chương', 'Hàng Bột', 'Láng Hạ', 'Khâm Thiên', 'Thổ Quan',
          'Nam Đồng', 'Trung Phụng', 'Quang Trung', 'Trung Liệt', 'Phương Liên',
          'Thịnh Quang', 'Trung Tự', 'Kim Liên', 'Phương Mai', 'Ngã Tư Sở',
          'Khương Thượng'
        ]
      },
      {
        district: 'Hai Bà Trưng',
        wards: [
          'Nguyễn Du', 'Bạch Đằng', 'Phạm Đình Hổ', 'Lê Đại Hành', 'Đồng Nhân',
          'Phố Huế', 'Đống Mác', 'Thanh Lương', 'Thanh Nhàn', 'Cầu Dền',
          'Bách Khoa', 'Đồng Tâm', 'Vĩnh Tuy', 'Bạch Mai', 'Quỳnh Mai',
          'Quỳnh Lôi', 'Minh Khai', 'Trương Định'
        ]
      },
      {
        district: 'Hoàng Mai',
        wards: [
          'Thanh Trì', 'Vĩnh Hưng', 'Định Công', 'Mai Động', 'Tương Mai',
          'Đại Kim', 'Tân Mai', 'Hoàng Văn Thụ', 'Giáp Bát', 'Lĩnh Nam',
          'Thịnh Liệt', 'Trần Phú', 'Hoàng Liệt', 'Yên Sở'
        ]
      },
      {
        district: 'Thanh Xuân',
        wards: [
          'Nhân Chính', 'Thượng Đình', 'Khương Trung', 'Khương Mai', 'Thanh Xuân Trung',
          'Phương Liệt', 'Hạ Đình', 'Khương Đình', 'Thanh Xuân Bắc', 'Thanh Xuân Nam',
          'Kim Giang'
        ]
      }
    ]
  },
  {
    province: 'Hồ Chí Minh',
    districts: [
      {
        district: 'Quận 1',
        wards: [
          'Bến Nghé', 'Đa Kao', 'Bến Thành', 'Nguyễn Thái Bình', 'Phạm Ngũ Lão',
          'Cầu Ông Lãnh', 'Cô Giang', 'Nguyễn Cư Trinh', 'Cầu Kho', 'Tân Định',
          'Đa Kao', 'Cầu Ông Lãnh'
        ]
      },
      {
        district: 'Quận 2',
        wards: [
          'Thảo Điền', 'An Phú', 'Bình An', 'Bình Trưng Đông', 'Bình Trưng Tây',
          'Bình Khánh', 'An Khánh', 'Cát Lái', 'Thạnh Mỹ Lợi', 'An Lợi Đông',
          'Thủ Thiêm'
        ]
      },
      {
        district: 'Quận 3',
        wards: [
          'Võ Thị Sáu', 'Đa Kao', 'Cô Giang', 'Nguyễn Thái Bình', 'Phạm Ngũ Lão',
          'Cầu Ông Lãnh', 'Cô Giang', 'Nguyễn Cư Trinh', 'Cầu Kho', 'Tân Định'
        ]
      },
      {
        district: 'Quận 4',
        wards: [
          'Ward 1', 'Ward 2', 'Ward 3', 'Ward 4', 'Ward 5', 'Ward 6',
          'Ward 8', 'Ward 9', 'Ward 10', 'Ward 12', 'Ward 13', 'Ward 14',
          'Ward 15', 'Ward 16', 'Ward 18'
        ]
      },
      {
        district: 'Quận 5',
        wards: [
          'Ward 1', 'Ward 2', 'Ward 3', 'Ward 4', 'Ward 5', 'Ward 6',
          'Ward 7', 'Ward 8', 'Ward 9', 'Ward 10', 'Ward 11', 'Ward 12',
          'Ward 13', 'Ward 14', 'Ward 15'
        ]
      },
      {
        district: 'Bình Thạnh',
        wards: [
          'Ward 1', 'Ward 2', 'Ward 3', 'Ward 5', 'Ward 6', 'Ward 7',
          'Ward 11', 'Ward 12', 'Ward 13', 'Ward 14', 'Ward 15', 'Ward 17',
          'Ward 19', 'Ward 21', 'Ward 22', 'Ward 24', 'Ward 25', 'Ward 26',
          'Ward 27', 'Ward 28'
        ]
      },
      {
        district: 'Tân Bình',
        wards: [
          'Ward 1', 'Ward 2', 'Ward 3', 'Ward 4', 'Ward 5', 'Ward 6',
          'Ward 7', 'Ward 8', 'Ward 9', 'Ward 10', 'Ward 11', 'Ward 12',
          'Ward 13', 'Ward 14', 'Ward 15'
        ]
      },
      {
        district: 'Tân Phú',
        wards: [
          'Tân Sơn Nhì', 'Tây Thạnh', 'Sơn Kỳ', 'Tân Quý', 'Tân Thành',
          'Phú Thọ Hòa', 'Phú Thạnh', 'Phú Trung', 'Hòa Thạnh', 'Hiệp Tân',
          'Tân Thới Hòa'
        ]
      },
      {
        district: 'Phú Nhuận',
        wards: [
          'Ward 1', 'Ward 2', 'Ward 3', 'Ward 4', 'Ward 5', 'Ward 7',
          'Ward 8', 'Ward 9', 'Ward 10', 'Ward 11', 'Ward 12', 'Ward 13',
          'Ward 14', 'Ward 15', 'Ward 17'
        ]
      },
      {
        district: 'Gò Vấp',
        wards: [
          'Ward 1', 'Ward 3', 'Ward 4', 'Ward 5', 'Ward 6', 'Ward 7',
          'Ward 8', 'Ward 9', 'Ward 10', 'Ward 11', 'Ward 12', 'Ward 13',
          'Ward 14', 'Ward 15', 'Ward 16', 'Ward 17'
        ]
      }
    ]
  },
  {
    province: 'Đà Nẵng',
    districts: [
      {
        district: 'Hải Châu',
        wards: [
          'Hải Châu I', 'Hải Châu II', 'Phước Ninh', 'Thuận Phước', 'Thạch Thang',
          'Hải Châu', 'Nam Dương', 'Bình Hiên', 'Hòa Thuận Đông', 'Hòa Thuận Tây',
          'Hòa Cường Bắc', 'Hòa Cường Nam'
        ]
      },
      {
        district: 'Thanh Khê',
        wards: [
          'Thanh Khê Tây', 'Thanh Khê Đông', 'Xuân Hà', 'Tân Chính', 'Chính Gián',
          'Vĩnh Trung', 'Thạc Gián', 'An Khê', 'Hòa Khê'
        ]
      },
      {
        district: 'Sơn Trà',
        wards: [
          'An Hải Bắc', 'An Hải Đông', 'An Hải Tây', 'Mân Thái', 'Phước Mỹ',
          'Thọ Quang', 'Nại Hiên Đông'
        ]
      },
      {
        district: 'Ngũ Hành Sơn',
        wards: [
          'Mỹ An', 'Khuê Mỹ', 'Hòa Hải', 'Hòa Quý'
        ]
      },
      {
        district: 'Liên Chiểu',
        wards: [
          'Hòa Hiệp Bắc', 'Hòa Hiệp Nam', 'Hòa Khánh Bắc', 'Hòa Khánh Nam',
          'Hòa Minh'
        ]
      }
    ]
  },
  {
    province: 'Hải Phòng',
    districts: [
      {
        district: 'Hồng Bàng',
        wards: [
          'Máy Chai', 'Máy Tơ', 'Vạn Mỹ', 'Cầu Tre', 'Lạch Tray',
          'Đằng Giang', 'Lương Khánh Thiện', 'Gia Viên', 'Đông Khê', 'Cầu Đất',
          'Lê Lợi', 'Đằng Lâm', 'Phan Bội Châu', 'Máy Chai', 'Bắc Sơn'
        ]
      },
      {
        district: 'Ngô Quyền',
        wards: [
          'Máy Chai', 'Máy Tơ', 'Vạn Mỹ', 'Cầu Tre', 'Lạch Tray',
          'Đằng Giang', 'Lương Khánh Thiện', 'Gia Viên', 'Đông Khê', 'Cầu Đất',
          'Lê Lợi', 'Đằng Lâm', 'Phan Bội Châu'
        ]
      },
      {
        district: 'Lê Chân',
        wards: [
          'An Biên', 'An Dương', 'Cát Dài', 'Đông Hải', 'Dư Hàng',
          'Dư Hàng Kênh', 'Hàng Kênh', 'Hồ Nam', 'Lam Sơn', 'Niệm Nghĩa',
          'Nghĩa Xá', 'Trại Cau', 'Trần Nguyên Hãn', 'Vĩnh Niệm'
        ]
      },
      {
        district: 'Hải An',
        wards: [
          'Đằng Hải', 'Đằng Lâm', 'Đông Hải 1', 'Đông Hải 2', 'Nam Hải',
          'Cát Bi', 'Tràng Cát', 'Thành Tô'
        ]
      }
    ]
  },
  {
    province: 'Cần Thơ',
    districts: [
      {
        district: 'Ninh Kiều',
        wards: [
          'An Hòa', 'An Khánh', 'An Nghiệp', 'An Cư', 'An Hội',
          'An Thới', 'Cái Khế', 'Hưng Lợi', 'Tân An', 'Thới Bình',
          'Xuân Khánh', 'An Thới', 'Châu Văn Liêm', 'Thới Hòa'
        ]
      },
      {
        district: 'Ô Môn',
        wards: [
          'Châu Văn Liêm', 'Thới Hòa', 'Thới Long', 'Long Hưng', 'Thới An',
          'Trường Lạc', 'Phước Thới', 'Trường Thành', 'Trường Thạnh'
        ]
      },
      {
        district: 'Bình Thủy',
        wards: [
          'An Thới', 'Bình Thủy', 'Long Hòa', 'Long Tuyền', 'Thới An Đông',
          'An Thới', 'Trà An', 'Trà Nóc'
        ]
      },
      {
        district: 'Cái Răng',
        wards: [
          'Lê Bình', 'Hưng Phú', 'Hưng Thạnh', 'Ba Láng', 'Thường Thạnh',
          'Phú Thứ', 'Tân Phú', 'Phước Thới'
        ]
      }
    ]
  }
];

// Helper functions để lấy dữ liệu
export const getProvinces = (): string[] => {
  return vietnamAddresses.map(addr => addr.province);
};

export const getDistrictsByProvince = (province: string): string[] => {
  const provinceData = vietnamAddresses.find(addr => addr.province === province);
  return provinceData ? provinceData.districts.map(d => d.district) : [];
};

export const getWardsByDistrict = (province: string, district: string): string[] => {
  const provinceData = vietnamAddresses.find(addr => addr.province === province);
  if (!provinceData) return [];
  
  const districtData = provinceData.districts.find(d => d.district === district);
  return districtData ? districtData.wards : [];
};

// Search functions
export const searchProvinces = (query: string): string[] => {
  const lowerQuery = query.toLowerCase();
  return vietnamAddresses
    .map(addr => addr.province)
    .filter(province => province.toLowerCase().includes(lowerQuery));
};

export const searchDistricts = (province: string, query: string): string[] => {
  const lowerQuery = query.toLowerCase();
  const districts = getDistrictsByProvince(province);
  return districts.filter(district => district.toLowerCase().includes(lowerQuery));
};

export const searchWards = (province: string, district: string, query: string): string[] => {
  const lowerQuery = query.toLowerCase();
  const wards = getWardsByDistrict(province, district);
  return wards.filter(ward => ward.toLowerCase().includes(lowerQuery));
};


