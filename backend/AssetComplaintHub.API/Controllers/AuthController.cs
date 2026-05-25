using AssetComplaintHub.API.Data;
using AssetComplaintHub.API.DTOs;
using AssetComplaintHub.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetComplaintHub.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(AppDbContext db, JwtService jwt) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var employee = await db.Employees
            .Include(e => e.Department)
            .FirstOrDefaultAsync(e => e.Email == req.Email && e.IsActive);

        if (employee is null || !BCrypt.Net.BCrypt.Verify(req.Password, employee.PasswordHash))
            return Unauthorized(new { message = "Invalid credentials" });

        var token = jwt.GenerateToken(employee);

        return Ok(new LoginResponse(
            token,
            employee.EmployeeId,
            employee.FullName,
            employee.Email,
            employee.Role,
            employee.Department?.Name ?? "Unknown",
            employee.DepartmentId));
    }
}
