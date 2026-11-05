namespace VBuilding.Cases;

/// <summary>
/// The three kinds of case the MVP handles. Anything an occupant raises is one of these;
/// the specification deliberately keeps the list short rather than modelling every workflow.
/// </summary>
public enum CaseType
{
    /// <summary>Phản ánh — noise, corridor encroachment, cleanliness, rule breaches.</summary>
    Feedback = 0,

    /// <summary>Sự cố — lift, water, power, fire safety, shared equipment.</summary>
    Incident = 1,

    /// <summary>Yêu cầu — repair registration, goods lift booking, other procedures.</summary>
    Request = 2
}

/// <summary>
/// Vai trò người gửi — in what capacity the case was raised. Separate from the login role on
/// purpose: a staff member may file on behalf of a visitor, and a visitor has no login at all.
/// </summary>
public enum ReporterKind
{
    /// <summary>Cư dân / Chủ hộ — owner or tenant alike.</summary>
    Resident = 0,

    /// <summary>Khách vãng lai — visitor, courier, contractor working in an apartment.</summary>
    Guest = 1,

    /// <summary>Chủ đầu tư.</summary>
    Investor = 2,

    /// <summary>Ban quản trị.</summary>
    Board = 3,

    /// <summary>Ban quản lý.</summary>
    Management = 4,

    /// <summary>Đối tác / Khác — waste, internet, power or water supplier and the like.</summary>
    Partner = 9
}

/// <summary>Mức ưu tiên. Set by the management board, not by the reporter.</summary>
public enum CasePriority
{
    Normal = 0,
    Important = 1,
    Urgent = 2
}

/// <summary>
/// The nine states of the case machine. Numbers are persisted, so they may never be reordered.
/// Legal transitions live in <see cref="CaseStateMachine"/> rather than on the entity, because
/// who may perform them is a policy the specification states separately from the states.
/// </summary>
public enum CaseStatus
{
    /// <summary>Mới tạo — the resident has just submitted it.</summary>
    New = 0,

    /// <summary>Đã tiếp nhận — management has acknowledged receipt. This stops the SLA clock.</summary>
    Received = 1,

    /// <summary>Đang xác minh — a staff member is checking the situation on site.</summary>
    Verifying = 2,

    /// <summary>Đang xử lý — the work to be done is known and under way.</summary>
    InProgress = 3,

    /// <summary>Chờ bên thứ ba — waiting on a lift company or another contractor.</summary>
    WaitingThirdParty = 4,

    /// <summary>Cần bổ sung thông tin — not enough information to proceed.</summary>
    NeedMoreInfo = 5,

    /// <summary>Đã xử lý xong — staff consider the work finished, pending confirmation.</summary>
    Resolved = 6,

    /// <summary>Đã đóng — confirmed and archived. Terminal.</summary>
    Closed = 7,

    /// <summary>Không hợp lệ / Hủy — duplicate, mistaken, or out of scope. Terminal.</summary>
    Rejected = 9
}

/// <summary>
/// Kết quả xác minh — what the person who went to look actually found.
/// Prefixed with Case so the enum never collides with the property that holds it.
/// </summary>
public enum CaseVerificationResult
{
    /// <summary>Xác nhận phản ánh đúng.</summary>
    Confirmed = 0,

    /// <summary>Không xác minh được — nothing observable by the time staff arrived.</summary>
    NotVerifiable = 1,

    /// <summary>Đã chấm dứt — the situation had already ended on its own.</summary>
    AlreadyStopped = 2,

    /// <summary>Chưa đủ thông tin để kết luận.</summary>
    InsufficientInfo = 3
}

/// <summary>Bộ phận xử lý — which team owns the work.</summary>
public enum HandlingDepartment
{
    Security = 0,
    Technical = 1,
    Cleaning = 2,
    Management = 3,
    Other = 9
}

/// <summary>
/// What a timeline row records. The timeline is append-only: the specification forbids deleting
/// history, so there is no event for removing anything.
/// </summary>
public enum CaseEventType
{
    Created = 0,
    StatusChanged = 1,
    Assigned = 2,
    PriorityChanged = 3,
    EtaChanged = 4,
    NextUpdateScheduled = 5,
    NoteAdded = 6,
    AttachmentAdded = 7,
    VerificationRecorded = 8,
    EscalatedToBoard = 9,
    EmergencyDeclared = 10,
    InformationRequested = 11,
    InformationSupplied = 12
}

/// <summary>Whether a file is evidence the reporter attached or evidence of the handling.</summary>
public enum AttachmentKind
{
    /// <summary>Ảnh/video the reporter attached when raising the case.</summary>
    Report = 0,

    /// <summary>Bằng chứng xử lý — photos, minutes or documents produced while handling it.</summary>
    Handling = 1
}
