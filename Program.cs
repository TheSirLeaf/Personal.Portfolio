using System.Globalization;
using Microsoft.AspNetCore.Localization;
using Personal.Portfolio.Components;
using Personal.Portfolio.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddRazorComponents()
    .AddInteractiveServerComponents();

const string DefaultCulture = "pt-BR";
var supportedCultures = new[] { "pt-BR", "en-US" };

builder.Services.AddRequestLocalization(options =>
{
    options.SetDefaultCulture(DefaultCulture)
        .AddSupportedCultures(supportedCultures)
        .AddSupportedUICultures(supportedCultures);
    options.RequestCultureProviders = [new CookieRequestCultureProvider()];
});

builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton<ProfileService>();
builder.Services.AddScoped<LocalizationService>();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error", createScopeForErrors: true);
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}
app.UseStatusCodePagesWithReExecute("/not-found", createScopeForStatusCodePages: true);
app.UseHttpsRedirection();

app.UseRequestLocalization();

app.UseAntiforgery();

app.MapStaticAssets();
app.MapRazorComponents<App>()
    .AddInteractiveServerRenderMode();

app.MapGet("/culture/{culture}", (string culture, string? redirectTo, HttpContext http) =>
{
    if (!supportedCultures.Contains(culture, StringComparer.OrdinalIgnoreCase))
    {
        return Results.BadRequest();
    }

    http.Response.Cookies.Append(
        CookieRequestCultureProvider.DefaultCookieName,
        CookieRequestCultureProvider.MakeCookieValue(new RequestCulture(culture)),
        new CookieOptions
        {
            Expires = DateTimeOffset.UtcNow.AddYears(1),
            IsEssential = true,
            Secure = true,
            SameSite = SameSiteMode.Lax
        });

    return Results.LocalRedirect(string.IsNullOrWhiteSpace(redirectTo) ? "/" : redirectTo);
});

app.Run();
