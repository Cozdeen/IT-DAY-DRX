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
public class AssetsController(AppDbContext db) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst("employeeId")!.Value);
    private string CurrentRole => User.FindFirst("role")!.Value;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var query = db.Assets
            .AsNoTracking()
            .Include(a => a.AssignedTo)
            .Include(a => a.Department)
            .Include(a => a.Complaints)
            .AsQueryable();

        if (CurrentRole == "USER")
            query = query.Where(a => a.AssignedToId == CurrentUserId);

        var assets = (await query
            .OrderBy(a => a.Name)
            .ToListAsync())
            .Select(MapToDto)
            .ToList();

        return Ok(assets);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var a = await db.Assets
            .AsNoTracking()
            .Include(x => x.AssignedTo)
            .Include(x => x.Department)
            .Include(x => x.Complaints)
            .FirstOrDefaultAsync(x => x.AssetId == id);

        if (a is null) return NotFound();
        if (CurrentRole == "USER" && a.AssignedToId != CurrentUserId) return Forbid();

        return Ok(MapToDto(a));
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Create([FromBody] CreateAssetRequest req)
    {
        if (await db.Assets.AnyAsync(a => a.AssetTag == req.AssetTag))
            return Conflict(new { message = "Asset tag already exists" });

        var asset = new Asset
        {
            Name = req.Name, AssetTag = req.AssetTag, Type = req.Type,
            SerialNumber = req.SerialNumber, PurchaseDate = req.PurchaseDate,
            AssignedToId = req.AssignedToId, DepartmentId = req.DepartmentId,
            Status = req.Status, Description = req.Description,
        };
        db.Assets.Add(asset);
        await db.SaveChangesAsync();

        await db.Entry(asset).Reference(a => a.AssignedTo).LoadAsync();
        await db.Entry(asset).Reference(a => a.Department).LoadAsync();
        return CreatedAtAction(nameof(GetById), new { id = asset.AssetId }, MapToDto(asset));
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "ADMIN,DEPT_RESPONSIBLE")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateAssetRequest req)
    {
        var asset = await db.Assets.FindAsync(id);
        if (asset is null) return NotFound();

        asset.Name = req.Name; asset.Type = req.Type; asset.SerialNumber = req.SerialNumber;
        asset.PurchaseDate = req.PurchaseDate; asset.AssignedToId = req.AssignedToId;
        asset.DepartmentId = req.DepartmentId; asset.Status = req.Status;
        asset.Description = req.Description;

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Delete(int id)
    {
        var asset = await db.Assets.FindAsync(id);
        if (asset is null) return NotFound();

        if (await db.Complaints.AnyAsync(c => c.AssetId == id && c.Status != "CLOSED" && c.Status != "REJECTED"))
            return Conflict(new { message = "Cannot delete asset with open complaints" });

        db.Assets.Remove(asset);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static AssetDto MapToDto(Asset a) => new(
        a.AssetId, a.Name, a.AssetTag, a.Type, a.SerialNumber, a.PurchaseDate,
        a.AssignedToId, a.AssignedTo?.FullName,
        a.DepartmentId, a.Department?.Name,
        a.Status, a.Description, a.CreatedAt,
        a.Complaints.Count(c => c.Status != "CLOSED" && c.Status != "REJECTED"));
}
