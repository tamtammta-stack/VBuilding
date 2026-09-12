using Volo.Abp.BlobStoring;

namespace VBuilding.Cases;

/// <summary>
/// Blob container the photos and videos of a case live in. Only the metadata of an attachment is
/// stored in SQL; the bytes go here, so a case row stays small enough to page over.
/// </summary>
[BlobContainerName("case-attachments")]
public class CaseAttachmentContainer
{
}
