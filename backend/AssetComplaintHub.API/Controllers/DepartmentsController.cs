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
public class DepartmentsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var depts = (await db.Departments
            .Include(d => d.Responsible)
            .Include(d => d.Employees)
            .Include(d => d.Assets)
            .OrderBy(d => d.Name)
            .ToListAsync())
            .Select(MapToDto)
            .ToList();
        return Ok(depts);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var d = await db.Departments
            .Include(x => x.Responsible)
            .Include(x => x.Employees)
            .Include(x => x.Assets)
            .FirstOrDefaultAsync(x => x.DepartmentId == id);
        if (d is null) return NotFound();
        return Ok(MapToDto(d));
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Create([FromBody] CreateDepartmentRequest req)
    {
        var dept = new Department { Name = req.Name, Description = req.Description, ResponsibleId = req.ResponsibleId };
        db.Departments.Add(dept);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = dept.DepartmentId }, MapToDto(dept));
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateDepartmentRequest req)
    {
        var dept = await db.Departments.FindAsync(id);
        if (dept is null) return NotFound();
        dept.Name = req.Name; dept.Description = req.Description; dept.ResponsibleId = req.ResponsibleId;
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static DepartmentDto MapToDto(Department d) => new(
        d.DepartmentId, d.Name, d.Description,
        d.ResponsibleId, d.Responsible?.FullName,
        d.Employees.Count, d.Assets.Count, d.CreatedAt);
}
