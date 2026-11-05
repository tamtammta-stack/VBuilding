using Microsoft.AspNetCore.Authorization;
using VBuilding.Permissions.Dtos;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Authorization.Permissions;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;

namespace VBuilding.Permissions;

/// <summary>
/// Read side of the permission history. There is no write side here on purpose: lines are
/// written by the services that make the change, and nothing deletes them.
/// </summary>
[Authorize(VBuildingPermissions.PermissionHistory.Default)]
public class PermissionChangeLogAppService : VBuildingAppService
{
    private readonly IRepository<PermissionChangeLog, Guid> _repository;
    private readonly IRepository<IdentityUser, Guid> _userRepository;
    private readonly IPermissionDefinitionManager _permissionDefinitions;

    public PermissionChangeLogAppService(
        IRepository<PermissionChangeLog, Guid> repository,
        IRepository<IdentityUser, Guid> userRepository,
        IPermissionDefinitionManager permissionDefinitions)
    {
        _repository = repository;
        _userRepository = userRepository;
        _permissionDefinitions = permissionDefinitions;
    }

    public async Task<PagedResultDto<PermissionChangeLogDto>> GetListAsync(GetPermissionChangeLogInput input)
    {
        var lines = await _repository.GetQueryableAsync();
        var users = await _userRepository.GetQueryableAsync();

        if (input.TargetKind is { } kind) lines = lines.Where(l => l.TargetKind == kind);
        if (!input.TargetKey.IsNullOrWhiteSpace()) lines = lines.Where(l => l.TargetKey == input.TargetKey);

        var query = from line in lines
                    join user in users on line.CreatorId equals user.Id into actors
                    from actor in actors.DefaultIfEmpty()
                    select new { line, ActorName = actor == null ? null : (actor.Name ?? actor.UserName) };

        if (!input.Filter.IsNullOrWhiteSpace())
        {
            var filter = input.Filter!.Trim();
            query = query.Where(x =>
                x.line.TargetName.Contains(filter) ||
                x.line.ItemName.Contains(filter) ||
                (x.ActorName != null && x.ActorName.Contains(filter)));
        }

        var totalCount = await AsyncExecuter.CountAsync(query);
        var rows = await AsyncExecuter.ToListAsync(query
            .OrderByDescending(x => x.line.CreationTime)
            .Skip(input.SkipCount)
            .Take(input.MaxResultCount));

        var items = new List<PermissionChangeLogDto>(rows.Count);
        foreach (var row in rows)
            items.Add(await ToDtoAsync(row.line, row.ActorName));

        return new PagedResultDto<PermissionChangeLogDto>(totalCount, items);
    }

    private async Task<PermissionChangeLogDto> ToDtoAsync(PermissionChangeLog line, string? actorName) => new()
    {
        Id = line.Id,
        ChangedAt = line.CreationTime,
        ChangedByUserId = line.CreatorId,
        ChangedByName = actorName,
        TargetKind = line.TargetKind,
        TargetKey = line.TargetKey,
        TargetName = line.TargetName,
        ChangeKind = line.ChangeKind,
        ItemName = line.ItemName,
        ItemDisplayName = await DisplayNameOfAsync(line),
        IsGranted = line.IsGranted
    };

    /// <summary>A permission reads as "Cases › Close" rather than "VBuilding.Cases.Close"; a role keeps its name for the client to translate.</summary>
    private async Task<string> DisplayNameOfAsync(PermissionChangeLog line)
    {
        if (line.ChangeKind != PermissionChangeKind.Permission) return line.ItemName;

        var definition = await _permissionDefinitions.GetOrNullAsync(line.ItemName);
        if (definition is null) return line.ItemName;

        var own = definition.DisplayName?.Localize(StringLocalizerFactory) ?? line.ItemName;
        return definition.Parent is null ? own : $"{definition.Parent.DisplayName?.Localize(StringLocalizerFactory)} › {own}";
    }
}
