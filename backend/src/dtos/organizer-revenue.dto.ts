import { IsString, IsOptional, IsEnum, IsInt, Min, Matches } from "class-validator";
import { Transform } from "class-transformer";

/**
 * DTO cho organizer revenue queries
 * Chỉ thêm mới, không xóa code hiện có
 * Sử dụng class-validator theo chuẩn của dự án
 */

// DTO cho query danh sách event revenues
export class GetEventRevenuesQueryDto {
    @IsOptional()
    @Transform(({ value }) => parseInt(value, 10))
    @IsInt()
    @Min(1)
    page?: number = 1;

    @IsOptional()
    @Transform(({ value }) => parseInt(value, 10))
    @IsInt()
    @Min(1)
    limit?: number = 10;

    @IsOptional()
    @Transform(({ value }) => {
        if (value === undefined || value === "") return undefined;
        return value === "true";
    })
    isSettled?: boolean;

    @IsOptional()
    @IsEnum(["createdAt", "totalRevenue", "eventEndTime"])
    sortBy?: "createdAt" | "totalRevenue" | "eventEndTime" = "createdAt";

    @IsOptional()
    @IsEnum(["asc", "desc"])
    sortOrder?: "asc" | "desc" = "desc";
}

// DTO cho query doanh thu theo khoảng thời gian
export class GetRevenueByDateRangeQueryDto {
    @IsString()
    startDate!: string;

    @IsString()
    endDate!: string;
}

// DTO cho query doanh thu theo tháng
export class GetMonthlyRevenueStatsQueryDto {
    @Transform(({ value }) => parseInt(value, 10))
    @IsInt()
    @Min(2000)
    year!: number;
}

// DTO cho params eventId
export class EventIdParamDto {
    @IsString()
    @Matches(/^[0-9a-fA-F]{24}$/, {
        message: "Invalid event ID format",
    })
    eventId!: string;
}
