namespace VBuilding;

/// <summary>
/// Business error codes. ABP looks the display text up in the localization files by these codes,
/// so clients receive the message in their own language without hard-coding it in the backend.
/// </summary>
public static class VBuildingDomainErrorCodes
{
    public const string ProjectCodeAlreadyExists = "VBuilding:ProjectCodeAlreadyExists";
    public const string ProjectHasBuildings = "VBuilding:ProjectHasBuildings";
    public const string ProjectInactive = "VBuilding:ProjectInactive";
    public const string BuildingCodeAlreadyExists = "VBuilding:BuildingCodeAlreadyExists";
    public const string ApartmentCodeAlreadyExists = "VBuilding:ApartmentCodeAlreadyExists";
    public const string FloorLevelAlreadyExists = "VBuilding:FloorLevelAlreadyExists";
    public const string PlateNumberAlreadyExists = "VBuilding:PlateNumberAlreadyExists";
    public const string ApartmentHasResidents = "VBuilding:ApartmentHasResidents";
    public const string ApartmentHasVehicles = "VBuilding:ApartmentHasVehicles";
    public const string ApartmentHasPets = "VBuilding:ApartmentHasPets";
    public const string FloorHasApartments = "VBuilding:FloorHasApartments";
    public const string BuildingHasFloors = "VBuilding:BuildingHasFloors";
    public const string ResidentOwnsVehicle = "VBuilding:ResidentOwnsVehicle";
    public const string ResidentNotInApartment = "VBuilding:ResidentNotInApartment";
    public const string ResidentAlreadyHasAccount = "VBuilding:ResidentAlreadyHasAccount";

    // Billing
    public const string NoActiveFeeType = "VBuilding:NoActiveFeeType";
    public const string InvoiceAlreadyPaid = "VBuilding:InvoiceAlreadyPaid";
    public const string InvoiceCancelled = "VBuilding:InvoiceCancelled";
    public const string InvalidPaymentAmount = "VBuilding:InvalidPaymentAmount";
    public const string FeeTypeCodeAlreadyExists = "VBuilding:FeeTypeCodeAlreadyExists";
    public const string FeeTypeInUse = "VBuilding:FeeTypeInUse";

    // Cases
    public const string CaseInvalidTransition = "VBuilding:CaseInvalidTransition";
    public const string CaseAlreadyClosed = "VBuilding:CaseAlreadyClosed";
    public const string CaseNotAssigned = "VBuilding:CaseNotAssigned";
    public const string CaseEtaReasonRequired = "VBuilding:CaseEtaReasonRequired";
    public const string CaseHandlingMethodRequired = "VBuilding:CaseHandlingMethodRequired";
    public const string CaseFinalResultRequired = "VBuilding:CaseFinalResultRequired";
    public const string CaseVerificationRequired = "VBuilding:CaseVerificationRequired";
    public const string CaseUseOutcomeEndpoint = "VBuilding:CaseUseOutcomeEndpoint";
    public const string IssueGroupInactive = "VBuilding:IssueGroupInactive";
    public const string InvalidSlaMinutes = "VBuilding:InvalidSlaMinutes";
    public const string IssueGroupCodeAlreadyExists = "VBuilding:IssueGroupCodeAlreadyExists";
    public const string IssueGroupInUse = "VBuilding:IssueGroupInUse";
    public const string AttachmentTooLarge = "VBuilding:AttachmentTooLarge";
    public const string TooManyAttachments = "VBuilding:TooManyAttachments";
    public const string UnsupportedAttachmentType = "VBuilding:UnsupportedAttachmentType";

    // Plans and features
    public const string PlanCodeAlreadyExists = "VBuilding:PlanCodeAlreadyExists";
    public const string PlanInUse = "VBuilding:PlanInUse";
    public const string CannotDeleteDefaultPlan = "VBuilding:CannotDeleteDefaultPlan";
    public const string FeatureLimitReached = "VBuilding:FeatureLimitReached";
    public const string FeatureNotAvailable = "VBuilding:FeatureNotAvailable";

    // Invitations
    public const string InvitationEmailAlreadyRegistered = "VBuilding:InvitationEmailAlreadyRegistered";
    public const string InvitationAlreadySent = "VBuilding:InvitationAlreadySent";
    public const string InvitationAlreadyAccepted = "VBuilding:InvitationAlreadyAccepted";
    public const string InvitationNotPending = "VBuilding:InvitationNotPending";
    public const string InvitationExpired = "VBuilding:InvitationExpired";
    public const string InvitationInvalidToken = "VBuilding:InvitationInvalidToken";
    public const string InvitationNoRecipients = "VBuilding:InvitationNoRecipients";
}
