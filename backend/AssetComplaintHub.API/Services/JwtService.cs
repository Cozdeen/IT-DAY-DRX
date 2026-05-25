using AssetComplaintHub.API.Models;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace AssetComplaintHub.API.Services;

public class JwtService(IConfiguration config)
{
    public string GenerateToken(Employee employee)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim("employeeId", employee.EmployeeId.ToString()),
            new Claim(ClaimTypes.Email, employee.Email),
            new Claim("role", employee.Role),
            new Claim(ClaimTypes.Role, employee.Role),
            new Claim("departmentId", employee.DepartmentId.ToString()),
            new Claim("fullName", employee.FullName),
        };

        var expiry = DateTime.UtcNow.AddHours(double.Parse(config["Jwt:ExpiryHours"] ?? "8"));

        var token = new JwtSecurityToken(
            issuer: config["Jwt:Issuer"],
            audience: config["Jwt:Audience"],
            claims: claims,
            expires: expiry,
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
