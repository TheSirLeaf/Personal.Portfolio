using System.Collections.Concurrent;
using System.Text.Json;
using Personal.Portfolio.Models;

namespace Personal.Portfolio.Services;

public sealed class ProfileService(IWebHostEnvironment environment)
{
    private static readonly ConcurrentDictionary<string, ProfileData?> Cache = new();
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public ProfileData Get(string culture)
    {
        foreach (var name in CultureCandidates(culture))
        {
            var data = Cache.GetOrAdd(name, Load);
            if (data is not null)
            {
                return data;
            }
        }

        return new ProfileData { Name = "Portfolio" };
    }

    private ProfileData? Load(string culture)
    {
        var path = Path.Combine(environment.ContentRootPath, "Data", $"profile.{culture}.json");
        if (!File.Exists(path))
        {
            return null;
        }

        return JsonSerializer.Deserialize<ProfileData>(File.ReadAllText(path), JsonOptions);
    }

    private static IEnumerable<string> CultureCandidates(string culture)
    {
        yield return culture;
        var dash = culture.IndexOf('-');
        if (dash > 0)
        {
            yield return culture[..dash];
        }

        yield return "pt-BR";
        yield return "en-US";
    }
}
