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
public class ComplaintsController(AppDbContext db) : ControllerBase
{
    private int CurrentUserId => int.Parse(User.FindFirst("employeeId")!.Value);
    private string CurrentRole => User.FindFirst("role")!.Value;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status, [FromQuery] int? departmentId)
    {
        var query = db.Complaints
            .AsNoTracking()
            .Include(c => c.Asset).ThenInclude(a => a.Department)
            .Include(c => c.SubmittedBy)
            .Include(c => c.AssignedTo)
            .AsQueryable();

        if (CurrentRole == "USER")
            query = query.Where(c => c.SubmittedById == CurrentUserId);
        else if (CurrentRole == "DEPT_RESPONSIBLE")
        {
            var deptId = await db.Employees
                .Where(e => e.EmployeeId == CurrentUserId)
                .Select(e => (int?)e.DepartmentId)
                .FirstOrDefaultAsync();
            if (deptId is null) return Unauthorized(new { message = "Employee record not found." });
            query = query.Where(c => c.Asset.DepartmentId == deptId);
        }

        if (!string.IsNullOrEmpty(status))
            query = query.Where(c => c.Status == status);
        if (departmentId.HasValue)
            query = query.Where(c => c.Asset.DepartmentId == departmentId);

        var result = (await query
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync())
            .Select(MapToDto)
            .ToList();

        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var c = await db.Complaints
            .AsNoTracking()
            .Include(x => x.Asset).ThenInclude(a => a.Department)
            .Include(x => x.SubmittedBy)
            .Include(x => x.AssignedTo)
            .Include(x => x.Comments).ThenInclude(cc => cc.Author)
            .Include(x => x.Workflows).ThenInclude(wf => wf.ChangedBy)
            .Include(x => x.Attachments).ThenInclude(a => a.UploadedBy)
            .FirstOrDefaultAsync(x => x.ComplaintId == id);

        if (c is null) return NotFound();
        if (CurrentRole == "USER" && c.SubmittedById != CurrentUserId) return Forbid();

        var showInternal = CurrentRole != "USER";

        return Ok(new ComplaintDetailDto(
            c.ComplaintId, c.Title, c.Description, c.Priority, c.Status,
            c.AssetId, c.Asset.Name, c.Asset.AssetTag, c.Asset.Type,
            c.SubmittedById, c.SubmittedBy.FullName,
            c.AssignedToId, c.AssignedTo?.FullName,
            c.Resolution, c.CreatedAt, c.UpdatedAt, c.ResolvedAt,
            c.Asset.Department?.Name ?? "N/A", c.Asset.DepartmentId ?? 0,
            c.Comments
                .Where(cc => showInternal || !cc.IsInternal)
                .OrderBy(cc => cc.CreatedAt)
                .Select(cc => new CommentDto(cc.CommentId, cc.AuthorId, cc.Author.FullName, cc.Content, cc.IsInternal, cc.CreatedAt))
                .ToList(),
            c.Workflows
                .OrderBy(wf => wf.ChangedAt)
                .Select(wf => new WorkflowDto(wf.WorkflowId, wf.OldStatus, wf.NewStatus, wf.ChangedById, wf.ChangedBy.FullName, wf.Comment, wf.ChangedAt))
                .ToList(),
            c.Attachments
                .OrderBy(a => a.UploadedAt)
                .Select(a => new AttachmentDto(a.AttachmentId, a.FileName, a.FileSize, a.ContentType, a.UploadedById, a.UploadedBy.FullName, a.UploadedAt))
                .ToList()));
    }

    [HttpPost("{id}/attachments")]
    public async Task<IActionResult> AddAttachment(int id, IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file provided." });
        if (file.Length > 10 * 1024 * 1024)
            return BadRequest(new { message = "File size exceeds the 10 MB limit." });

        var allowed = new HashSet<string>
        {
            "image/jpeg", "image/png", "image/gif", "image/webp",
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "text/plain",
        };
        if (!allowed.Contains(file.ContentType))
            return BadRequest(new { message = "File type not allowed. Accepted: images, PDF, Word, Excel, plain text." });

        var complaint = await db.Complaints.FindAsync(id);
        if (complaint is null) return NotFound();
        if (CurrentRole == "USER" && complaint.SubmittedById != CurrentUserId) return Forbid();

        var dir = Path.Combine(Directory.GetCurrentDirectory(), "uploads", id.ToString());
        Directory.CreateDirectory(dir);

        var ext      = Path.GetExtension(file.FileName);
        var saved    = $"{Guid.NewGuid()}{ext}";
        var fullPath = Path.Combine(dir, saved);

        await using (var fs = new FileStream(fullPath, FileMode.Create))
            await file.CopyToAsync(fs);

        var att = new ComplaintAttachment
        {
            ComplaintId  = id,
            FileName     = file.FileName,
            FilePath     = fullPath,
            FileSize     = file.Length,
            ContentType  = file.ContentType,
            UploadedById = CurrentUserId,
        };
        db.ComplaintAttachments.Add(att);
        await db.SaveChangesAsync();

        await db.Entry(att).Reference(a => a.UploadedBy).LoadAsync();

        return Ok(new AttachmentDto(att.AttachmentId, att.FileName, att.FileSize, att.ContentType, att.UploadedById, att.UploadedBy.FullName, att.UploadedAt));
    }

    [HttpGet("{id}/attachments/{attachmentId}/download")]
    public async Task<IActionResult> DownloadAttachment(int id, int attachmentId)
    {
        var att = await db.ComplaintAttachments
            .Include(a => a.Complaint)
            .FirstOrDefaultAsync(a => a.AttachmentId == attachmentId && a.ComplaintId == id);

        if (att is null) return NotFound();
        if (CurrentRole == "USER" && att.Complaint.SubmittedById != CurrentUserId) return Forbid();
        if (!System.IO.File.Exists(att.FilePath))
            return NotFound(new { message = "File not found on disk." });

        var stream = new FileStream(att.FilePath, FileMode.Open, FileAccess.Read);
        return File(stream, att.ContentType, att.FileName);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateComplaintRequest req)
    {
        var asset = await db.Assets.FindAsync(req.AssetId);
        if (asset is null) return BadRequest(new { message = "Asset not found" });
        if (CurrentRole == "USER" && asset.AssignedToId != CurrentUserId)
            return Forbid();

        var complaint = new Complaint
        {
            Title = req.Title, Description = req.Description, Priority = req.Priority,
            Status = "NEW", AssetId = req.AssetId, SubmittedById = CurrentUserId,
        };
        db.Complaints.Add(complaint);
        await db.SaveChangesAsync();

        db.ComplaintWorkflows.Add(new ComplaintWorkflow
        {
            ComplaintId = complaint.ComplaintId, OldStatus = null, NewStatus = "NEW",
            ChangedById = CurrentUserId, Comment = "Complaint submitted",
        });
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetById), new { id = complaint.ComplaintId }, new { complaint.ComplaintId });
    }

    [HttpPatch("{id}/status")]
    [Authorize(Roles = "ADMIN,DEPT_RESPONSIBLE")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateComplaintStatusRequest req)
    {
        var complaint = await db.Complaints
            .FirstOrDefaultAsync(c => c.ComplaintId == id);
        if (complaint is null) return NotFound(new { message = "Complaint not found." });

        if (req.NewStatus == complaint.Status && req.AssignedToId.HasValue)
        {
            complaint.AssignedToId = req.AssignedToId.Value;
            complaint.UpdatedAt    = DateTime.UtcNow;

            var assignee = await db.Employees.AsNoTracking()
                .Where(e => e.EmployeeId == req.AssignedToId.Value)
                .Select(e => e.FullName)
                .FirstOrDefaultAsync();

            db.ComplaintWorkflows.Add(new ComplaintWorkflow
            {
                ComplaintId = id,
                OldStatus   = complaint.Status,
                NewStatus   = complaint.Status,
                ChangedById = CurrentUserId,
                Comment     = $"Assigned to {assignee ?? "technician"}",
            });

            await db.SaveChangesAsync();
            return NoContent();
        }

        var validTransitions = new Dictionary<string, string[]>
        {
            ["NEW"]         = ["IN_REVIEW", "REJECTED"],
            ["IN_REVIEW"]   = ["IN_PROGRESS", "REJECTED"],
            ["IN_PROGRESS"] = ["RESOLVED", "REJECTED"],
            ["RESOLVED"]    = ["CLOSED"],
            ["CLOSED"]      = [],
            ["REJECTED"]    = [],
        };

        if (!validTransitions.TryGetValue(complaint.Status, out var allowed) || !allowed.Contains(req.NewStatus))
            return BadRequest(new { message = $"Transition from {complaint.Status} to {req.NewStatus} is not allowed" });

        if (req.NewStatus == "RESOLVED" && string.IsNullOrWhiteSpace(req.Resolution))
            return BadRequest(new { message = "A resolution summary is required when marking a complaint as Resolved." });

        var oldStatus = complaint.Status;
        complaint.Status = req.NewStatus;
        complaint.UpdatedAt = DateTime.UtcNow;
        if (req.AssignedToId.HasValue) complaint.AssignedToId = req.AssignedToId;
        if (!string.IsNullOrEmpty(req.Resolution)) complaint.Resolution = req.Resolution;
        if (req.NewStatus == "RESOLVED") complaint.ResolvedAt = DateTime.UtcNow;

        db.ComplaintWorkflows.Add(new ComplaintWorkflow
        {
            ComplaintId = id, OldStatus = oldStatus, NewStatus = req.NewStatus,
            ChangedById = CurrentUserId, Comment = req.Comment,
        });

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPatch("{id}/assign")]
    [Authorize(Roles = "ADMIN,DEPT_RESPONSIBLE")]
    public async Task<IActionResult> AssignToMe(int id)
    {
        var complaint = await db.Complaints
            .FirstOrDefaultAsync(c => c.ComplaintId == id);
        if (complaint is null) return NotFound(new { message = "Complaint not found." });

        var openStatuses = new[] { "NEW", "IN_REVIEW", "IN_PROGRESS" };
        if (!openStatuses.Contains(complaint.Status))
            return BadRequest(new { message = "Can only assign open complaints." });

        complaint.AssignedToId = CurrentUserId;
        complaint.UpdatedAt    = DateTime.UtcNow;

        var me = await db.Employees.AsNoTracking()
            .FirstOrDefaultAsync(e => e.EmployeeId == CurrentUserId);

        db.ComplaintWorkflows.Add(new ComplaintWorkflow
        {
            ComplaintId = id,
            OldStatus   = complaint.Status,
            NewStatus   = complaint.Status,
            ChangedById = CurrentUserId,
            Comment     = $"Picked up by {me?.FullName ?? "technician"}",
        });

        await db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id}/comments")]
    public async Task<IActionResult> AddComment(int id, [FromBody] AddCommentRequest req)
    {
        var complaint = await db.Complaints.FindAsync(id);
        if (complaint is null) return NotFound();
        if (CurrentRole == "USER" && complaint.SubmittedById != CurrentUserId) return Forbid();
        if (req.IsInternal && CurrentRole == "USER") return Forbid();

        var comment = new ComplaintComment
        {
            ComplaintId = id, AuthorId = CurrentUserId,
            Content = req.Content, IsInternal = req.IsInternal,
        };
        db.ComplaintComments.Add(comment);
        await db.SaveChangesAsync();
        return Ok(new { comment.CommentId });
    }

    [HttpGet("stats")]
    [Authorize(Roles = "ADMIN,DEPT_RESPONSIBLE")]
    public async Task<IActionResult> GetStats()
    {
        var complaints = await db.Complaints
            .Include(c => c.Asset).ThenInclude(a => a.Department)
            .ToListAsync();

        var byDept = complaints
            .Where(c => c.Asset.Department != null)
            .GroupBy(c => c.Asset.Department!.Name)
            .Select(g => new DeptStatDto(g.Key, g.Count()))
            .ToList();

        return Ok(new ComplaintStatsDto(
            complaints.Count,
            complaints.Count(c => c.Status == "NEW"),
            complaints.Count(c => c.Status == "IN_REVIEW"),
            complaints.Count(c => c.Status == "IN_PROGRESS"),
            complaints.Count(c => c.Status == "RESOLVED"),
            complaints.Count(c => c.Status == "CLOSED"),
            complaints.Count(c => c.Status == "REJECTED"),
            byDept));
    }

    private static ComplaintDto MapToDto(Complaint c) => new(
        c.ComplaintId, c.Title, c.Description, c.Priority, c.Status,
        c.AssetId, c.Asset.Name, c.Asset.AssetTag,
        c.SubmittedById, c.SubmittedBy.FullName,
        c.AssignedToId, c.AssignedTo?.FullName,
        c.Resolution, c.CreatedAt, c.UpdatedAt, c.ResolvedAt,
        c.Asset.Department?.Name ?? "N/A", c.Asset.DepartmentId ?? 0);
}
