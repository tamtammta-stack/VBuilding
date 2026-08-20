namespace VBuilding.Imports.Dtos;

public class ImportRowErrorDto
{
    public int Row { get; set; }
    public string Message { get; set; } = default!;

    public ImportRowErrorDto()
    {
    }

    public ImportRowErrorDto(int row, string message)
    {
        Row = row;
        Message = message;
    }
}

public class ImportResultDto
{
    public int TotalRows { get; set; }
    public int SuccessCount { get; set; }
    public int SkippedCount { get; set; }
    public List<ImportRowErrorDto> Errors { get; set; } = new();
}
