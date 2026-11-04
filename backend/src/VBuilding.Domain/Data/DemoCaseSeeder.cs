using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Buildings;
using VBuilding.Cases;
using VBuilding.Residents;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Guids;
using Volo.Abp.Identity;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Data;

/// <summary>
/// Back-dated cases across the whole state machine, so a fresh installation shows a coordination
/// list worth looking at: some answered in time, some late, some still waiting on a contractor,
/// and two whose estimate already had to be moved once.
/// </summary>
public class DemoCaseSeeder : ITransientDependency
{
    /// <summary>Demo cases are handled by the admin account, so the board shows a real name.</summary>
    private const string AssigneeNormalizedUserName = "ADMIN";

    /// <summary>Gap between two steps of the demo handling history.</summary>
    private const int StepMinutes = 45;

    /// <summary>How much of the commitment a case answered on time actually used.</summary>
    private const double OnTimeRatio = 0.5;

    /// <summary>How far past the commitment a case answered late landed.</summary>
    private const double LateRatio = 2.5;

    private sealed record DemoCase(
        string IssueGroupCode,
        string Content,
        string LocationText,
        CaseStatus Status,
        int ApartmentIndex,
        int HoursAgo,
        bool AnsweredLate);

    /// <summary>Everything a single demo case needs, gathered once so the builders stay readable.</summary>
    private sealed record SeedContext(
        Building Building,
        List<Apartment> Apartments,
        List<Resident> Residents,
        Dictionary<string, IssueGroup> Groups,
        Guid ActorUserId);

    /// <summary>
    /// How a case reaches each status. Written out rather than derived, because every edge here
    /// has to be one the state machine allows and that is easier to check by reading.
    /// </summary>
    private static readonly IReadOnlyDictionary<CaseStatus, CaseStatus[]> Paths =
        new Dictionary<CaseStatus, CaseStatus[]>
        {
            [CaseStatus.New] = Array.Empty<CaseStatus>(),
            [CaseStatus.Received] = new[] { CaseStatus.Received },
            [CaseStatus.Verifying] = new[] { CaseStatus.Received, CaseStatus.Verifying },
            [CaseStatus.NeedMoreInfo] = new[] { CaseStatus.Received, CaseStatus.NeedMoreInfo },
            [CaseStatus.InProgress] = new[]
            {
                CaseStatus.Received, CaseStatus.Verifying, CaseStatus.InProgress
            },
            [CaseStatus.WaitingThirdParty] = new[]
            {
                CaseStatus.Received, CaseStatus.Verifying, CaseStatus.InProgress,
                CaseStatus.WaitingThirdParty
            },
            [CaseStatus.Resolved] = new[]
            {
                CaseStatus.Received, CaseStatus.Verifying, CaseStatus.InProgress, CaseStatus.Resolved
            },
            [CaseStatus.Closed] = new[]
            {
                CaseStatus.Received, CaseStatus.Verifying, CaseStatus.InProgress,
                CaseStatus.Resolved, CaseStatus.Closed
            },
            [CaseStatus.Rejected] = new[] { CaseStatus.Rejected }
        };

    private static readonly DemoCase[] Samples =
    {
        new("NOISE", "Căn hộ tầng trên hát karaoke sau 23h, nhà có trẻ nhỏ không ngủ được.",
            "Căn hộ A02.01", CaseStatus.Received, 0, 3, false),
        new("NOISE", "Tiếng khoan tường vào giờ nghỉ trưa, đã nhắc nhưng vẫn tiếp tục.",
            "Căn hộ A03.02", CaseStatus.New, 1, 1, false),
        new("CORRIDOR", "Hộ bên cạnh để tủ giày và xe đạp chắn lối thoát hiểm.",
            "Hành lang tầng 2", CaseStatus.Verifying, 1, 20, true),
        new("LIFT", "Thang máy số 2 dừng giữa tầng 5 và 6, có người mắc kẹt bên trong.",
            "Thang máy số 2", CaseStatus.InProgress, 2, 6, false),
        new("WATER", "Cả trục căn hộ 05 mất nước từ sáng sớm, bể ngầm không lên nước.",
            "Trục căn hộ 05", CaseStatus.WaitingThirdParty, 0, 30, false),
        new("WATER", "Vòi nước cuối hành lang rò rỉ liên tục, sàn đọng nước.",
            "Hành lang tầng 3", CaseStatus.New, 2, 26, false),
        new("POWER", "Mất điện khu vực hầm để xe, đèn chiếu sáng không hoạt động.",
            "Hầm để xe B1", CaseStatus.Resolved, 1, 72, false),
        new("FIRE", "Bình chữa cháy tủ PCCC tầng 3 đã hết hạn kiểm định.",
            "Tủ PCCC tầng 3", CaseStatus.Closed, 2, 200, false),
        new("CLEANING", "Rác để tràn ra ngoài phòng thu gom, bốc mùi sang thang bộ.",
            "Phòng thu gom rác tầng 1", CaseStatus.Closed, 0, 120, true),
        new("REPAIR", "Đăng ký sửa chữa nhà vệ sinh, dự kiến thi công trong ba ngày.",
            "Căn hộ A01.03", CaseStatus.InProgress, 1, 40, false),
        new("FREIGHT", "Đăng ký dùng thang chở hàng để chuyển đồ vào sáng thứ Bảy.",
            "Thang chở hàng", CaseStatus.NeedMoreInfo, 2, 10, false),
        new("OTHER", "Phản ánh trùng với vụ việc đã ghi nhận trước đó trong ngày.",
            "Sảnh tầng 1", CaseStatus.Rejected, 0, 50, false)
    };

    private readonly IRepository<Case, Guid> _caseRepository;
    private readonly IRepository<IssueGroup, Guid> _issueGroupRepository;
    private readonly IIdentityUserRepository _userRepository;
    private readonly IGuidGenerator _guidGenerator;
    private readonly ICurrentTenant _currentTenant;

    public ILogger<DemoCaseSeeder> Logger { get; set; }

    public DemoCaseSeeder(
        IRepository<Case, Guid> caseRepository,
        IRepository<IssueGroup, Guid> issueGroupRepository,
        IIdentityUserRepository userRepository,
        IGuidGenerator guidGenerator,
        ICurrentTenant currentTenant)
    {
        _caseRepository = caseRepository;
        _issueGroupRepository = issueGroupRepository;
        _userRepository = userRepository;
        _guidGenerator = guidGenerator;
        _currentTenant = currentTenant;
        Logger = NullLogger<DemoCaseSeeder>.Instance;
    }

    public async Task SeedAsync(Building building, List<Apartment> apartments, List<Resident> residents)
    {
        if (await _caseRepository.AnyAsync()) return;

        // Without a real account there is nobody to report or handle a case, and the aggregate
        // refuses to move one along without an owner. Nothing is seeded rather than half of it.
        var actor = await _userRepository.FindByNormalizedUserNameAsync(AssigneeNormalizedUserName);
        if (actor is null) return;

        var groups = (await _issueGroupRepository.GetListAsync())
            .ToDictionary(g => g.Code, StringComparer.OrdinalIgnoreCase);

        var context = new SeedContext(building, apartments, residents, groups, actor.Id);
        var cases = new List<Case>();
        var usedPerDay = new Dictionary<string, int>();

        // Oldest first, so each day's numbers follow the order the cases were reported in.
        foreach (var sample in Samples.Where(s => groups.ContainsKey(s.IssueGroupCode))
                     .OrderByDescending(s => s.HoursAgo))
        {
            var reportedAt = DateTime.UtcNow.AddHours(-sample.HoursAgo);
            var prefix = CaseCode.DayPrefix(reportedAt);
            var sequence = usedPerDay[prefix] = usedPerDay.GetValueOrDefault(prefix) + 1;

            cases.Add(Build(context, sample, reportedAt, CaseCode.Build(prefix, sequence)));
        }

        await _caseRepository.InsertManyAsync(cases, autoSave: true);
        Logger.LogInformation("Created {Count} demo cases", cases.Count);
    }

    // ---------------- helpers ----------------

    private Case Build(SeedContext context, DemoCase sample, DateTime reportedAt, string code)
    {
        var group = context.Groups[sample.IssueGroupCode];
        var apartment = context.Apartments.ElementAtOrDefault(sample.ApartmentIndex);

        var subject = new Case(_guidGenerator.Create(), _currentTenant.Id, code,
            group.CaseType, group, context.Building.Id, context.ActorUserId,
            sample.LocationText, sample.Content, reportedAt)
        {
            // Back-dated so the yearly report and the SLA figures have real history to work with.
            CreationTime = reportedAt
        };

        // Location goes through the aggregate: both fields have private setters, because moving a
        // case is an act the timeline is supposed to see.
        subject.SetLocation(apartment?.FloorId, apartment?.Id);

        // The admin account stands in for the reporter too: it is the only real login a fresh
        // installation has, which keeps "cases I raised" from being empty on the first visit.
        var resident = context.Residents.FirstOrDefault(r => r.ApartmentId == apartment?.Id);
        subject.SetReporterContext(resident?.Id, apartment?.Id).MarkCreated(context.ActorUserId);

        Advance(subject, context.ActorUserId, sample, reportedAt);
        return subject;
    }

    /// <summary>Walks the case to its demo status along a path the state machine allows.</summary>
    private void Advance(Case subject, Guid actor, DemoCase sample, DateTime reportedAt)
    {
        var path = Paths[sample.Status];
        if (path.Length == 0) return;

        var answeredAt = reportedAt.AddMinutes(
            subject.SlaMinutes * (sample.AnsweredLate ? LateRatio : OnTimeRatio));

        // A rejected case is a duplicate; nobody is given work on it.
        if (sample.Status != CaseStatus.Rejected)
            subject.AssignTo(actor, subject.Department ?? HandlingDepartment.Management, actor, answeredAt);

        var step = answeredAt;
        foreach (var status in path)
        {
            step = step.AddMinutes(StepMinutes);
            Move(subject, status, actor, step);
        }

        AddHistory(subject, actor, reportedAt);
    }

    private static void Move(Case subject, CaseStatus status, Guid actor, DateTime at)
    {
        switch (status)
        {
            case CaseStatus.Resolved:
                subject.Resolve("Đã kiểm tra hiện trường và xử lý theo quy trình.", null, actor, at);
                break;
            case CaseStatus.Closed:
                subject.Close("Đã xử lý xong, người phản ánh xác nhận không còn vấn đề.", actor, at);
                break;
            case CaseStatus.Rejected:
                subject.Reject("Trùng với vụ việc đã ghi nhận trước đó.", actor, at);
                break;
            default:
                subject.ChangeStatus(status, actor, at);
                break;
        }
    }

    /// <summary>
    /// The notes and the estimate history. Only cases still being worked on get an ETA, because
    /// the aggregate refuses to move the estimate of a case that is already finished.
    /// </summary>
    private void AddHistory(Case subject, Guid actor, DateTime reportedAt)
    {
        subject.AddNote(_guidGenerator.Create(), actor,
            "Đã liên hệ người phản ánh để xác nhận tình trạng.", isInternal: false);
        subject.AddNote(_guidGenerator.Create(), actor,
            "Ghi chú nội bộ: cần theo dõi thêm nếu tái diễn trong tuần.", isInternal: true);

        if (subject.Status is not (CaseStatus.InProgress or CaseStatus.WaitingThirdParty)) return;

        subject.SetEta(_guidGenerator.Create(), reportedAt.AddHours(8),
            "Ước tính ban đầu sau khi khảo sát hiện trường.", "Đã xác định nguyên nhân.", actor);
        subject.SetEta(_guidGenerator.Create(), reportedAt.AddHours(30),
            "Nhà thầu báo chậm giao vật tư thay thế.", "Đã tháo thiết bị, chờ linh kiện.", actor);
        subject.ScheduleNextUpdate(DateTime.UtcNow.AddHours(4), actor);
    }
}
