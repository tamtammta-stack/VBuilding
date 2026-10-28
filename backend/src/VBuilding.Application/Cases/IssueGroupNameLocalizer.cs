using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Options;
using VBuilding.Localization;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Localization;

namespace VBuilding.Cases;

/// <summary>
/// Shows the built-in issue groups in the reader's language.
///
/// The seeder writes a translated name into <see cref="IssueGroup.Name"/> once, in whatever culture
/// the migrator happened to run under, so every reader used to see the language of the deployment
/// rather than their own. A stored name that matches none of the translations of its code was typed
/// by management on purpose, and is shown as it is.
/// </summary>
public class IssueGroupNameLocalizer : ITransientDependency
{
    private readonly IStringLocalizer<VBuildingResource> _localizer;
    private readonly AbpLocalizationOptions _options;

    public IssueGroupNameLocalizer(
        IStringLocalizer<VBuildingResource> localizer,
        IOptions<AbpLocalizationOptions> options)
    {
        _localizer = localizer;
        _options = options.Value;
    }

    public string Localize(string code, string storedName)
    {
        var key = IssueGroup.LocalizationPrefix + code;
        var current = _localizer[key];

        if (current.ResourceNotFound) return storedName;

        return TranslationsOf(key).Contains(storedName.Trim()) ? current.Value : storedName;
    }

    /// <summary>
    /// Codes of the built-in groups whose name contains <paramref name="filter"/> in any language,
    /// so searching for "Tiếng ồn" still finds a group stored as "Noise".
    /// </summary>
    public List<string> CodesMatching(string filter)
    {
        var codes = new HashSet<string>();

        foreach (var language in _options.Languages)
        {
            using (CultureHelper.Use(language.CultureName))
            {
                codes.UnionWith(_localizer.GetAllStrings(includeParentCultures: false)
                    .Where(s => s.Name.StartsWith(IssueGroup.LocalizationPrefix))
                    .Where(s => s.Value.Contains(filter, StringComparison.CurrentCultureIgnoreCase))
                    .Select(s => s.Name[IssueGroup.LocalizationPrefix.Length..]));
            }
        }

        return codes.ToList();
    }

    private HashSet<string> TranslationsOf(string key)
    {
        var translations = new HashSet<string>();

        foreach (var language in _options.Languages)
        {
            using (CultureHelper.Use(language.CultureName))
            {
                translations.Add(_localizer[key].Value);
            }
        }

        return translations;
    }
}
