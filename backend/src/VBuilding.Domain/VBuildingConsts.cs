namespace VBuilding;

public static class VBuildingConsts
{
    public const string DbTablePrefix = "App";
    public const string? DbSchema = null;

    /// <summary>Admin account created by ABP on the first seed run; change it right after signing in.</summary>
    public const string AdminEmailDefaultValue = "admin@vbuilding.local";
    public const string AdminPasswordDefaultValue = "1q2w3E*";

    public static class MaxLengths
    {
        public const int Code = 50;
        public const int Name = 200;
        public const int Phone = 30;
        public const int Email = 200;
        public const int Address = 500;
        public const int Note = 500;
        public const int PlateNumber = 20;

        /// <summary>Base64 of a SHA-256 digest is always 44 characters; rounded up for headroom.</summary>
        public const int TokenHash = 64;

        /// <summary>Comma-separated role names carried by an invitation.</summary>
        public const int RoleNames = 512;
    }

    public static class Cases
    {
        /// <summary>Free-text fields on a case: description, notes, causes, results.</summary>
        public const int MaxTextLength = 2000;

        /// <summary>Prefix of the human-readable case number, e.g. #261030-001.</summary>
        public const string CodePrefix = "#";

        /// <summary>
        /// Digits in the daily sequence. Beyond 999 cases a day the number still works but grows
        /// a digit, and text sorting within that one day stops matching the order of arrival.
        /// </summary>
        public const int CodeSequenceDigits = 3;

        /// <summary>Five minutes is the shortest promise anyone can realistically keep.</summary>
        public const int MinSlaMinutes = 5;

        /// <summary>Thirty days; anything longer is not a response commitment.</summary>
        public const int MaxSlaMinutes = 43200;

        /// <summary>
        /// Ceiling for one uploaded photo or video, in megabytes, when no plan says otherwise.
        /// This is the fallback CaseAttachmentAppService uses; a tenant's plan usually overrides it.
        /// </summary>
        public const int MaxAttachmentMegabytes = 25;

        /// <summary>
        /// Transport ceiling for one upload, in megabytes — larger than
        /// <see cref="MaxAttachmentMegabytes"/> on purpose.
        ///
        /// The two numbers answer different questions. This one is what ASP.NET Core refuses to
        /// even read off the wire, and [RequestSizeLimit] needs a compile-time constant, so it
        /// cannot ask the caller's plan. Pinning it to the fallback would cap the transport below
        /// what the top tier is sold with and reject a 100 MB upload before the per-plan check
        /// ever got the chance to allow it. So this stays at the largest size any tier offers and
        /// the real gate remains in CaseAttachmentAppService, which does know the plan.
        /// </summary>
        public const int MaxAttachmentMegabytesHardCeiling = 100;

        /// <summary>How many attachments one case may carry, report and handling evidence together.</summary>
        public const int MaxAttachments = 20;

        /// <summary>Window the "related history" panel looks back over, in months.</summary>
        public const int RelatedHistoryMonths = 12;
    }

    public static class Billing
    {
        /// <summary>Days between the issue date and the due date when the caller does not supply one.</summary>
        public const int DefaultDueDays = 15;
    }

    public static class Invitations
    {
        /// <summary>How long an invitation link stays valid when the caller does not say.</summary>
        public const int DefaultValidDays = 7;

        /// <summary>Upper bound so a link can never be left open indefinitely.</summary>
        public const int MaxValidDays = 90;

        /// <summary>Lower bound: a caller-supplied date any closer would arrive already dead.</summary>
        public const int MinValidHours = 1;

        /// <summary>Guard against someone pasting a whole mailing list into the invite box.</summary>
        public const int MaxRecipientsPerRequest = 50;
    }
}
