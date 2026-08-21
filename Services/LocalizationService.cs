using System.Collections.Concurrent;
using System.Globalization;
using System.Text.Json;

namespace Personal.Portfolio.Services;

public sealed class LocalizationService(IWebHostEnvironment environment)
{
    private static readonly ConcurrentDictionary<string, Dictionary<string, string>> Cache = new();
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public string CurrentCulture => CultureInfo.CurrentUICulture.Name;

    public bool IsEnglish => CurrentCulture.StartsWith("en", StringComparison.OrdinalIgnoreCase);

    public string T(string key)
    {
        foreach (var name in CultureCandidates(CurrentCulture))
        {
            var dict = Cache.GetOrAdd(name, Load);
            if (dict.TryGetValue(key, out var value))
            {
                return value;
            }
        }

        return key;
    }

    private Dictionary<string, string> Load(string culture)
    {
        try
        {
            var path = Path.Combine(environment.ContentRootPath, "i18n", $"{culture}.json");
            if (!File.Exists(path))
            {
                return [];
            }

            var raw = JsonSerializer.Deserialize<Dictionary<string, string>>(File.ReadAllText(path), JsonOptions);
            return raw ?? [];
        }
        catch
        {
            return [];
        }
    }

    private IEnumerable<string> CultureCandidates(string culture)
    {
        yield return culture;
        var dash = culture.IndexOf('-');
        if (dash > 0)
        {
            yield return culture[..dash];
        }

        yield return "en-US";
    }
}
