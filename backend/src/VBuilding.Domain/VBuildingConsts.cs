namespace VBuilding;

public static class VBuildingConsts
{
    public const string DbTablePrefix = "App";
    public const string? DbSchema = null;

    /// <summary>Tài khoản quản trị được ABP tạo ở lần seed đầu tiên (đổi ngay sau khi đăng nhập).</summary>
    public const string AdminEmailDefaultValue = "admin@vbuilding.local";
    public const string AdminPasswordDefaultValue = "1q2w3E*";

    public static class MaxLengths
    {
        public const int Code = 50;
        public const int Name = 200;
        public const int Phone = 30;
        public const int Email = 200;
        public const int Address = 500;
        public const int Note = 500;
        public const int PlateNumber = 20;
    }
}
