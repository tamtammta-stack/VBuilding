using VBuilding.Features;
using VBuilding.Residents;
using Volo.Abp;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;

namespace VBuilding.Cases;

/// <summary>
/// Creates cases and answers the questions that need more than one entity to decide: what the
/// next case number is, which apartment the reporter belongs to, and what else has happened at
/// the same place recently.
/// </summary>
public class CaseManager : DomainService
{
    /// <summary>
    /// What "unlimited" means for the review window, in months: a hundred years, which is longer
    /// than any building will hold records and short enough that DateTime.AddMonths survives it.
    /// int.MaxValue would throw.
    /// </summary>
    private const int UnlimitedWindowMonths = 1200;

    private readonly IRepository<Case, Guid> _caseRepository;
    private readonly IRepository<IssueGroup, Guid> _issueGroupRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly PlanLimitChecker _planLimits;

    public CaseManager(
        IRepository<Case, Guid> caseRepository,
        IRepository<IssueGroup, Guid> issueGroupRepository,
        IRepository<Resident, Guid> residentRepository,
        PlanLimitChecker planLimits)
    {
        _caseRepository = caseRepository;
        _issueGroupRepository = issueGroupRepository;
        _residentRepository = residentRepository;
        _planLimits = planLimits;
    }

    /// <summary>
    /// Raises a case on behalf of <paramref name="reporterUserId"/>. Everything the system can
    /// work out for itself — the number, the apartment, the SLA, the routing — is filled in here,
    /// so the reporter is only ever asked for the location and what happened.
    /// </summary>
    public async Task<Case> CreateAsync(Guid reporterUserId, Guid buildingId, Guid issueGroupId,
        string locationText, string content, DateTime? reportedAt = null)
    {
        var issueGroup = await _issueGroupRepository.GetAsync(issueGroupId);

        if (!issueGroup.IsActive)
            throw new BusinessException(VBuildingDomainErrorCodes.IssueGroupInactive)
                .WithData("Name", issueGroup.Name);

        var moment = reportedAt ?? Clock.Now;

        var newCase = new Case(
            GuidGenerator.Create(),
            CurrentTenant.Id,
            await GenerateCodeAsync(moment),
            issueGroup.CaseType,
            issueGroup,
            buildingId,
            reporterUserId,
            locationText,
            content,
            moment);

        var resident = await FindResidentAsync(reporterUserId);
        newCase.SetReporterContext(resident?.Id, resident?.ApartmentId);

        // Default the location to the reporter's own apartment; management can move it once
        // they know better, but most reports are about where the person lives.
        newCase.SetLocation(null, resident?.ApartmentId);

        await _caseRepository.InsertAsync(newCase.MarkCreated(reporterUserId));
        return newCase;
    }

    /// <summary>
    /// Next number in the form VB-2026-000125. The counter restarts every year, which is what
    /// operators expect when they read a case number aloud.
    /// </summary>
    public async Task<string> GenerateCodeAsync(DateTime? at = null)
    {
        var year = (at ?? Clock.Now).Year;
        var prefix = $"{VBuildingConsts.Cases.CodePrefix}-{year}-";

        // Counting rather than reading a sequence table keeps this transactional with the insert.
        // The unique index on Code is what actually guarantees no duplicate under concurrency.
        var used = await _caseRepository.CountAsync(x => x.Code.StartsWith(prefix));

        return prefix + (used + 1).ToString(new string('0', VBuildingConsts.Cases.CodeSequenceDigits));
    }

    /// <summary>
    /// Cases from the same apartment or the same issue group inside the review window.
    ///
    /// This exists so a person with the right permission can see that the same complaint has come
    /// up three times. The system draws no conclusion from it and applies no penalty — the
    /// specification is explicit that the decision stays with a human.
    ///
    /// How far back the window reaches is what the tiers differ on: seeing last year's pattern is
    /// the thing a paying workspace is buying.
    /// </summary>
    public async Task<List<Case>> GetRelatedHistoryAsync(Case subject, int maxResults = 10)
    {
        var windowMonths = await _planLimits.GetValueAsync(
            VBuildingFeatures.History.RelatedWindowMonths,
            VBuildingConsts.Cases.RelatedHistoryMonths,
            UnlimitedWindowMonths);

        var since = Clock.Now.AddMonths(-windowMonths);
        var cases = await _caseRepository.GetQueryableAsync();

        var query = cases.Where(x =>
            x.Id != subject.Id &&
            x.ReportedAt >= since &&
            (x.IssueGroupId == subject.IssueGroupId ||
             (subject.LocationApartmentId != null && x.LocationApartmentId == subject.LocationApartmentId)));

        return await AsyncExecuter.ToListAsync(
            query.OrderByDescending(x => x.ReportedAt).Take(maxResults));
    }

    /// <summary>Resident record behind a login, used to fill in the apartment automatically.</summary>
    public async Task<Resident?> FindResidentAsync(Guid userId) =>
        await _residentRepository.FirstOrDefaultAsync(r => r.UserId == userId);
}
