using Microsoft.AspNetCore.Authorization;
using VBuilding.Cases.Dtos;
using VBuilding.Permissions;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Authorization;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Cases;

/// <summary>
/// Nhóm vấn đề and the response commitment attached to each of them.
///
/// The commitment is the promise the building makes to its residents, so changing it is a
/// separate power from editing the label next to it: an edit that touches SlaMinutes needs
/// Cases.ChangeSla on top of IssueGroups.Edit.
/// </summary>
[Authorize(VBuildingPermissions.IssueGroups.Default)]
public class IssueGroupAppService : VBuildingAppService
{
    private readonly IRepository<IssueGroup, Guid> _issueGroupRepository;
    private readonly IRepository<Case, Guid> _caseRepository;
    private readonly IssueGroupNameLocalizer _issueGroupNames;

    public IssueGroupAppService(
        IRepository<IssueGroup, Guid> issueGroupRepository,
        IRepository<Case, Guid> caseRepository,
        IssueGroupNameLocalizer issueGroupNames)
    {
        _issueGroupRepository = issueGroupRepository;
        _caseRepository = caseRepository;
        _issueGroupNames = issueGroupNames;
    }

    public async Task<PagedResultDto<IssueGroupDto>> GetListAsync(GetIssueGroupListInput input)
    {
        var groups = await _issueGroupRepository.GetQueryableAsync();
        var cases = await _caseRepository.GetQueryableAsync();

        if (input.CaseType is { } caseType) groups = groups.Where(g => g.CaseType == caseType);
        if (input.IsActive is { } isActive) groups = groups.Where(g => g.IsActive == isActive);

        if (!input.Filter.IsNullOrWhiteSpace())
        {
            var filter = input.Filter!.Trim();
            var translatedCodes = _issueGroupNames.CodesMatching(filter);
            groups = groups.Where(g =>
                g.Code.Contains(filter) || g.Name.Contains(filter) || translatedCodes.Contains(g.Code));
        }

        var totalCount = await AsyncExecuter.CountAsync(groups);

        // Written out rather than routed through ToDto: a method call inside the expression tree
        // is not something EF Core can translate.
        var query = groups
            .OrderBy(g => g.DisplayOrder).ThenBy(g => g.Code)
            .Skip(input.SkipCount).Take(input.MaxResultCount)
            .Select(g => new IssueGroupDto
            {
                Id = g.Id,
                Code = g.Code,
                Name = g.Name,
                CaseType = g.CaseType,
                DefaultDepartment = g.DefaultDepartment,
                SlaMinutes = g.SlaMinutes,
                DefaultPriority = g.DefaultPriority,
                IsEmergencyByDefault = g.IsEmergencyByDefault,
                IsActive = g.IsActive,
                DisplayOrder = g.DisplayOrder,
                CaseCount = cases.Count(c => c.IssueGroupId == g.Id)
            });

        var items = await AsyncExecuter.ToListAsync(query);
        items.ForEach(item => item.Name = _issueGroupNames.Localize(item.Code, item.Name));

        return new PagedResultDto<IssueGroupDto>(totalCount, items);
    }

    /// <summary>Active groups in picker order; this is what the create-case form is built from.</summary>
    public async Task<ListResultDto<IssueGroupLookupDto>> GetLookupAsync()
    {
        var groups = await _issueGroupRepository.GetQueryableAsync();

        var query = groups
            .Where(g => g.IsActive)
            .OrderBy(g => g.DisplayOrder).ThenBy(g => g.Code)
            .Select(g => new IssueGroupLookupDto
            {
                Id = g.Id,
                Code = g.Code,
                Name = g.Name,
                CaseType = g.CaseType,
                DefaultDepartment = g.DefaultDepartment,
                SlaMinutes = g.SlaMinutes,
                IsEmergencyByDefault = g.IsEmergencyByDefault
            });

        var items = await AsyncExecuter.ToListAsync(query);
        items.ForEach(item => item.Name = _issueGroupNames.Localize(item.Code, item.Name));

        return new ListResultDto<IssueGroupLookupDto>(items);
    }

    [Authorize(VBuildingPermissions.IssueGroups.Create)]
    public async Task<IssueGroupDto> CreateAsync(CreateUpdateIssueGroupDto input)
    {
        var code = input.Code.Trim().ToUpperInvariant();
        if (await _issueGroupRepository.AnyAsync(g => g.Code == code))
            throw new BusinessException(VBuildingDomainErrorCodes.IssueGroupCodeAlreadyExists)
                .WithData("0", code);

        var group = new IssueGroup(GuidGenerator.Create(), CurrentTenant.Id, code, input.Name,
            input.CaseType, input.DefaultDepartment, input.SlaMinutes);

        ApplyOptions(group, input);
        await _issueGroupRepository.InsertAsync(group, autoSave: true);

        return ToDto(group, caseCount: 0);
    }

    [Authorize(VBuildingPermissions.IssueGroups.Edit)]
    public async Task<IssueGroupDto> UpdateAsync(Guid id, CreateUpdateIssueGroupDto input)
    {
        var group = await _issueGroupRepository.GetAsync(id);

        if (input.SlaMinutes != group.SlaMinutes)
        {
            // Moving the commitment rewrites the promise made to residents from now on, which the
            // matrix hands to the coordinator alone rather than to anyone who may rename a group.
            await AuthorizationService.CheckAsync(VBuildingPermissions.Cases.ChangeSla);
            group.SetSla(input.SlaMinutes);
        }

        // Code is identity: cases already reference it in exported reports, so it is read-only
        // after creation and the value in the input is ignored on purpose.
        group.Name = input.Name.Trim();
        group.CaseType = input.CaseType;
        group.DefaultDepartment = input.DefaultDepartment;
        ApplyOptions(group, input);

        await _issueGroupRepository.UpdateAsync(group, autoSave: true);
        return ToDto(group, await _caseRepository.CountAsync(c => c.IssueGroupId == id));
    }

    [Authorize(VBuildingPermissions.IssueGroups.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        // Cases copy the commitment but keep pointing at the group for its name, so removing a
        // used group would leave closed history without a label. Deactivate it instead.
        if (await _caseRepository.AnyAsync(c => c.IssueGroupId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.IssueGroupInUse);

        await _issueGroupRepository.DeleteAsync(id);
    }

    // ---------------- helpers ----------------

    private static void ApplyOptions(IssueGroup group, CreateUpdateIssueGroupDto input)
    {
        group.DefaultPriority = input.DefaultPriority;
        group.IsEmergencyByDefault = input.IsEmergencyByDefault;
        group.IsActive = input.IsActive;
        group.DisplayOrder = input.DisplayOrder;
    }

    private IssueGroupDto ToDto(IssueGroup group, int caseCount) =>
        new()
        {
            Id = group.Id,
            Code = group.Code,
            Name = _issueGroupNames.Localize(group.Code, group.Name),
            CaseType = group.CaseType,
            DefaultDepartment = group.DefaultDepartment,
            SlaMinutes = group.SlaMinutes,
            DefaultPriority = group.DefaultPriority,
            IsEmergencyByDefault = group.IsEmergencyByDefault,
            IsActive = group.IsActive,
            DisplayOrder = group.DisplayOrder,
            CaseCount = caseCount
        };
}
