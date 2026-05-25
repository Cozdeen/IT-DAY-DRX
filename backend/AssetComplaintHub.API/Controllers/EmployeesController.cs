using AssetComplaintHub.API.Data;
using AssetComplaintHub.API.DTOs;
using AssetComplaintHub.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AssetComplaintHub.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EmployeesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = "ADMIN,DEPT_RESPONSIBLE")]
    public async Task<IActionResult> GetAll()
    {
        var employees = (await db.Employees
            .Include(e => e.Department)
            .OrderBy(e => e.LastName)
            .ToListAsync())
            .Select(MapToDto)
            .ToList();
        return Ok(employees);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        if (CurrentRole == "USER" && id != CurrentUserId) return Forbid();

        var e = await db.Employees.Include(x => x.Department).FirstOrDefaultAsync(x => x.EmployeeId == id);
        if (e is null) return NotFound();
        return Ok(MapToDto(e));
    }

    private int CurrentUserId => int.Parse(User.FindFirst("employeeId")!.Value);
    private string CurrentRole => User.FindFirst("role")!.Value;

    [HttpPost]
    [Authorize(Roles = "ADMIN,DEPT_RESPONSIBLE")]
    public async Task<IActionResult> Create([FromBody] CreateEmployeeRequest req)
    {
        if (req.Role == "ADMIN" && CurrentRole != "ADMIN")
            return StatusCode(403, new { message = "Only an ADMIN can assign the ADMIN role." });

        if (await db.Employees.AnyAsync(e => e.Email == req.Email))
            return Conflict(new { message = "Email already in use" });

        var employee = new Employee
        {
            FirstName = req.FirstName, LastName = req.LastName,
            Email = req.Email, PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            Role = req.Role, DepartmentId = req.DepartmentId,
        };
        db.Employees.Add(employee);
        await db.SaveChangesAsync();
        await db.Entry(employee).Reference(e => e.Department).LoadAsync();
        return CreatedAtAction(nameof(GetById), new { id = employee.EmployeeId }, MapToDto(employee));
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "ADMIN,DEPT_RESPONSIBLE")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateEmployeeRequest req)
    {
        var employee = await db.Employees.FindAsync(id);
        if (employee is null) return NotFound();

        if (employee.Role == "ADMIN" && CurrentRole != "ADMIN")
            return StatusCode(403, new { message = "Only an ADMIN can modify another ADMIN's account." });

        if (req.Role == "ADMIN" && CurrentRole != "ADMIN")
            return StatusCode(403, new { message = "Only an ADMIN can assign the ADMIN role." });

        employee.FirstName = req.FirstName; employee.LastName = req.LastName;
        employee.Role = req.Role; employee.DepartmentId = req.DepartmentId;
        employee.IsActive = req.IsActive;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Delete(int id)
    {
        var employee = await db.Employees.FindAsync(id);
        if (employee is null) return NotFound();

        employee.IsActive = false;
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static EmployeeDto MapToDto(Employee e) => new(
        e.EmployeeId, e.FirstName, e.LastName, e.FullName, e.Email,
        e.Role, e.DepartmentId, e.Department?.Name ?? "Unknown", e.IsActive, e.CreatedAt);
}
