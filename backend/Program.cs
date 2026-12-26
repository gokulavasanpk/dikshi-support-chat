using DikshiSupport.Net.Data;
using DikshiSupport.Net.Endpoints;
using DikshiSupport.Net.Hubs;
using DikshiSupport.Net.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

var builder = WebApplication.CreateBuilder(args);

var appConfig = new AppConfig(builder.Configuration, builder.Environment.ContentRootPath);
builder.Services.AddSingleton(appConfig);
builder.Services.AddSingleton<ChatDb>();
builder.Services.AddSingleton<JwtService>();
builder.Services.AddSingleton<MailerService>();
builder.Services.AddSingleton<PushService>();
builder.Services.AddSingleton<PresenceTracker>();
builder.Services.AddHttpClient();
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.SetIsOriginAllowed(_ => true)
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = appConfig.SigningKey,
            ClockSkew = TimeSpan.FromMinutes(2),
        };
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                var path = context.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs/chat"))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            },
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddSignalR(options =>
{
    options.MaximumReceiveMessageSize = 10 * 1024 * 1024;
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Dikshi Support Chat API (.NET 10)",
        Version = "1.0.0",
        Description = "ASP.NET Core 10 + SignalR + Microsoft SQL Server backend for Dikshi Support Chat.",
    });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "Enter JWT token",
    });
    c.TagActionsBy(api =>
    {
        var path = (api.RelativePath ?? string.Empty).TrimStart('/').ToLowerInvariant();
        if (path.StartsWith("api/auth/") || path == "api/profile" || path == "api/admin/profile")
            return ["1. Auth & Profile"];
        if (path == "api/messages" || path.StartsWith("api/chat/") || path == "api/upload" || path.StartsWith("uploads/") || path.StartsWith("api/push/"))
            return ["2. Customer Chat & Media"];
        if (path.StartsWith("api/admin/team-members") || path.StartsWith("api/admin/developers") || path.StartsWith("api/admin/hardware-members"))
            return ["4. Team Management"];
        if (path.StartsWith("api/admin/"))
            return ["3. Admin & Support Desk"];
        if (path.StartsWith("api/developer/"))
            return ["5. Tech Support (Developer)"];
        if (path.StartsWith("api/hardware/"))
            return ["6. Hardware & Field Service"];
        if (path.StartsWith("api/history"))
            return ["7. History & Analytics"];
        if (path.StartsWith("api/reminders"))
            return ["8. Reminders"];
        return ["9. System & Pages"];
    });
    c.OrderActionsBy(api => $"{api.ActionDescriptor.DisplayName}_{api.HttpMethod}_{api.RelativePath}");
});

if (!string.IsNullOrEmpty(Environment.GetEnvironmentVariable("PORT")))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{appConfig.Port}");
}

var app = builder.Build();

// Initialize SQL Server schema & seed master admin + default team members
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ChatDb>();
    await db.EnsureInitializedAsync();
    await db.EnsureAdminProfileAsync(appConfig.AdminEmail, appConfig.AdminPassword, appConfig.AdminName);
}

app.UseStaticFiles();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

app.UseSwagger(c =>
{
    c.RouteTemplate = "swagger/{documentName}/swagger.json";
});
app.MapGet("/swagger.json", () => Results.Redirect("/swagger/v1/swagger.json"));
app.UseSwaggerUI(c =>
{
    c.RoutePrefix = "api-docs";
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Dikshi Support Chat API v1");
    c.DocumentTitle = "Dikshi Support Chat — Swagger API Docs";
    c.DocExpansion(Swashbuckle.AspNetCore.SwaggerUI.DocExpansion.None);
    c.ConfigObject.AdditionalItems["tagsSorter"] = "alpha";
});

app.MapHub<ChatHub>("/hubs/chat");
app.MapApiEndpoints();

app.Run();
