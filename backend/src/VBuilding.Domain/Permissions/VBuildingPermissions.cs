namespace VBuilding.Permissions;

/// <summary>
/// Permission names shared by the PermissionDefinitionProvider (application layer),
/// the [Authorize] attributes on app services and the data seeder (domain layer).
/// </summary>
public static class VBuildingPermissions
{
    public const string GroupName = "VBuilding";

    public static class Projects
    {
        public const string Default = GroupName + ".Projects";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Buildings
    {
        public const string Default = GroupName + ".Buildings";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Floors
    {
        public const string Default = GroupName + ".Floors";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Apartments
    {
        public const string Default = GroupName + ".Apartments";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Residents
    {
        public const string Default = GroupName + ".Residents";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
        public const string ManageAccount = Default + ".ManageAccount";
    }

    public static class Vehicles
    {
        public const string Default = GroupName + ".Vehicles";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Pets
    {
        public const string Default = GroupName + ".Pets";
        public const string Manage = Default + ".Manage";
    }

    public static class Import
    {
        public const string Default = GroupName + ".Import";
    }

    public static class FeeTypes
    {
        public const string Default = GroupName + ".FeeTypes";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Invoices
    {
        public const string Default = GroupName + ".Invoices";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";

        /// <summary>Bulk-create the invoices of a billing period.</summary>
        public const string Generate = Default + ".Generate";

        /// <summary>Record money received against an invoice.</summary>
        public const string Collect = Default + ".Collect";
    }

    /// <summary>
    /// Vụ việc. The split follows the permission matrix of the MVP specification, so each row of
    /// that table maps onto exactly one constant here and nothing is bundled together that the
    /// matrix separates — assigning, changing the SLA and closing are three different powers.
    ///
    /// There is deliberately no permission for deleting history: the specification states that
    /// nobody, at any level, may remove it.
    /// </summary>
    public static class Cases
    {
        public const string Default = GroupName + ".Cases";

        /// <summary>Raise a case. Everyone has this, including residents.</summary>
        public const string Create = Default + ".Create";

        /// <summary>
        /// See every case in the building. Without it a caller sees only the cases they raised,
        /// which is what makes the resident view safe by default rather than by filtering.
        /// </summary>
        public const string ViewAll = Default + ".ViewAll";

        /// <summary>Xem thông tin người phản ánh — the reporter's name, apartment and phone.</summary>
        public const string ViewReporter = Default + ".ViewReporter";

        /// <summary>Phân công người xử lý and choose the handling department.</summary>
        public const string Assign = Default + ".Assign";

        /// <summary>Thay SLA — override the response commitment inherited from the issue group.</summary>
        public const string ChangeSla = Default + ".ChangeSla";

        /// <summary>Thay ETA và thời điểm cập nhật tiếp theo.</summary>
        public const string ChangeEta = Default + ".ChangeEta";

        /// <summary>Move the case through the state machine and record the verification result.</summary>
        public const string Process = Default + ".Process";

        /// <summary>Ghi chú công khai — visible to the reporter.</summary>
        public const string PublicNote = Default + ".PublicNote";

        /// <summary>Ghi chú nội bộ — read and write management-only notes.</summary>
        public const string InternalNote = Default + ".InternalNote";

        /// <summary>Đề xuất hoàn thành — report the work as done, pending confirmation.</summary>
        public const string ProposeResolution = Default + ".ProposeResolution";

        /// <summary>Đóng vụ việc or mark it invalid.</summary>
        public const string Close = Default + ".Close";

        /// <summary>Chuyển cấp lên Ban quản trị.</summary>
        public const string Escalate = Default + ".Escalate";

        /// <summary>Turn on Emergency Mode, which relaxes the normal update timing.</summary>
        public const string Emergency = Default + ".Emergency";
    }

    /// <summary>Nhóm vấn đề and the response commitment attached to each of them.</summary>
    public static class IssueGroups
    {
        public const string Default = GroupName + ".IssueGroups";
        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";
    }

    public static class Invitations
    {
        public const string Default = GroupName + ".Invitations";

        /// <summary>Send invitation emails to new users.</summary>
        public const string Create = Default + ".Create";

        /// <summary>Re-send an existing invitation with a fresh link.</summary>
        public const string Resend = Default + ".Resend";

        /// <summary>Cancel a pending invitation.</summary>
        public const string Revoke = Default + ".Revoke";
    }

    /// <summary>
    /// The subscription catalogue. Host-side only: a tenant administrator may look at the plan
    /// their workspace is on, but the tiers themselves are what the operator sells.
    /// </summary>
    /// <summary>Reading who granted which right to whom, and when. Nobody can write or delete it.</summary>
    public static class PermissionHistory
    {
        public const string Default = GroupName + ".PermissionHistory";
    }

    public static class Plans
    {
        /// <summary>
        /// Read your own subscription and nothing else. Granted inside a tenant on purpose: a
        /// workspace administrator has to see how close they are to their own ceiling.
        /// </summary>
        public const string Default = GroupName + ".Plans";

        /// <summary>
        /// Read the catalogue itself — every tier, its price, and how many customers are on it.
        /// That is the operator's commercial position, so it is host-side and separate from
        /// <see cref="Default"/>, which only ever exposes the caller's own workspace.
        /// </summary>
        public const string ViewCatalogue = Default + ".ViewCatalogue";

        public const string Create = Default + ".Create";
        public const string Edit = Default + ".Edit";
        public const string Delete = Default + ".Delete";

        /// <summary>Move a workspace onto another tier.</summary>
        public const string Assign = Default + ".Assign";
    }

    public static class Reports
    {
        public const string Default = GroupName + ".Reports";
        public const string Export = Default + ".Export";
    }
}

/// <summary>
/// The four roles of the MVP specification, plus the technical super user ABP creates itself.
/// The names are the ones the permission matrix is written against.
/// </summary>
public static class VBuildingRoles
{
    /// <summary>Technical account that owns setup and configuration. Not an operational role.</summary>
    public const string Admin = "admin";

    /// <summary>Cư dân — raises cases and follows their own.</summary>
    public const string Resident = "resident";

    /// <summary>Nhân viên BQL — verifies and handles the work assigned to them.</summary>
    public const string Staff = "staff";

    /// <summary>Trưởng BQL — coordinates: classifies, assigns, sets timing, confirms and closes.</summary>
    public const string Manager = "manager";

    /// <summary>Ban quản trị — oversees quality, receives escalations, asks for explanations.</summary>
    public const string Board = "board";

    /// <summary>Chủ đầu tư — the developer; raises and follows cases like a resident does.</summary>
    public const string Investor = "investor";

    /// <summary>Đối tác / Khác — a supplier (waste, internet, utilities) reporting on their own behalf.</summary>
    public const string Partner = "partner";

    /// <summary>
    /// Roles that do not cost a staff seat on the subscription: the people a building serves, not
    /// the people who run it. Everything else counts against the plan's staff ceiling.
    /// </summary>
    public static readonly string[] SeatFree = { Resident, Investor, Partner };

    public static bool IsSeatFree(string? roleName) =>
        SeatFree.Any(role => string.Equals(role, roleName, StringComparison.OrdinalIgnoreCase));
}
