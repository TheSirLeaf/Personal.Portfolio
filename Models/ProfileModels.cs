namespace Personal.Portfolio.Models;

public sealed class ProfileData
{
    public string Name { get; set; } = string.Empty;
    public string Headline { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public string AvatarUrl { get; set; } = "/images/avatar.svg";
    public string Location { get; set; } = string.Empty;
    public List<SocialLink> Socials { get; set; } = [];
}

public sealed class SocialLink
{
    public string Platform { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
}
