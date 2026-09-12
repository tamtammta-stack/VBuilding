namespace VBuilding.Cases;

/// <summary>
/// Which status may follow which, and who is allowed to make the move.
///
/// The table is deliberately data rather than a chain of if-statements: the specification says
/// the transition rules will be reviewed on paper against real situations, and a table can be
/// read by someone who does not write C#.
///
/// Two ideas are kept apart on purpose. <see cref="CanTransition"/> answers "is this move legal
/// at all", which the aggregate enforces for everyone. Who is permitted to make it is a
/// permission question and stays in the application layer.
/// </summary>
public static class CaseStateMachine
{
    /// <summary>
    /// Allowed moves. Reading a row: from this status, the case may go to any of these.
    ///
    /// Notes on the less obvious edges:
    /// - Every live status may go to Rejected, because a duplicate can be spotted at any point.
    /// - NeedMoreInfo returns to Verifying rather than to New: the case has already been seen.
    /// - Resolved may go back to InProgress, which is what happens when a manager reviews the
    ///   work and finds it incomplete.
    /// - Closed and Rejected lead nowhere. Reopening would falsify the completion timestamps the
    ///   reports are built on; the correct action is a new case that references this one.
    /// </summary>
    private static readonly IReadOnlyDictionary<CaseStatus, CaseStatus[]> Transitions =
        new Dictionary<CaseStatus, CaseStatus[]>
        {
            // Acknowledgement always comes first: the reporter's timeline is expected to read
            // "đã tiếp nhận" before "đang xác minh", so New does not skip ahead to Verifying.
            [CaseStatus.New] = new[]
            {
                CaseStatus.Received, CaseStatus.Rejected
            },

            // No jump straight to WaitingThirdParty: a contractor is only called once somebody
            // has looked at the problem, which is what the test scenarios describe.
            [CaseStatus.Received] = new[]
            {
                CaseStatus.Verifying, CaseStatus.InProgress, CaseStatus.NeedMoreInfo,
                CaseStatus.Rejected
            },
            [CaseStatus.Verifying] = new[]
            {
                CaseStatus.InProgress, CaseStatus.NeedMoreInfo, CaseStatus.WaitingThirdParty,
                CaseStatus.Resolved, CaseStatus.Rejected
            },
            [CaseStatus.InProgress] = new[]
            {
                CaseStatus.WaitingThirdParty, CaseStatus.NeedMoreInfo, CaseStatus.Resolved,
                CaseStatus.Rejected
            },
            [CaseStatus.WaitingThirdParty] = new[]
            {
                CaseStatus.InProgress, CaseStatus.NeedMoreInfo, CaseStatus.Resolved,
                CaseStatus.Rejected
            },
            [CaseStatus.NeedMoreInfo] = new[]
            {
                CaseStatus.Verifying, CaseStatus.InProgress, CaseStatus.Rejected
            },
            // Rejected is reachable from here too: a manager reviewing finished work may discover
            // it was a duplicate, and pushing it back to InProgress first would falsify the history.
            [CaseStatus.Resolved] = new[]
            {
                CaseStatus.Closed, CaseStatus.InProgress, CaseStatus.Rejected
            },
            [CaseStatus.Closed] = Array.Empty<CaseStatus>(),
            [CaseStatus.Rejected] = Array.Empty<CaseStatus>()
        };

    /// <summary>Statuses that end the case and freeze its history.</summary>
    public static bool IsTerminal(CaseStatus status) =>
        status is CaseStatus.Closed or CaseStatus.Rejected;

    /// <summary>Statuses where the work is done, whether or not a manager has confirmed it.</summary>
    public static bool IsFinished(CaseStatus status) =>
        status is CaseStatus.Resolved or CaseStatus.Closed or CaseStatus.Rejected;

    /// <summary>Statuses that still count towards the "open cases" figure on the board.</summary>
    public static bool IsOpen(CaseStatus status) => !IsFinished(status);

    /// <summary>
    /// Waiting on somebody outside the building's own team. These are excluded from "our" SLA
    /// pressure in the coordination list, because chasing a contractor is a different problem.
    /// </summary>
    public static bool IsWaitingOnOthers(CaseStatus status) =>
        status is CaseStatus.WaitingThirdParty or CaseStatus.NeedMoreInfo;

    public static bool CanTransition(CaseStatus from, CaseStatus to) =>
        Transitions.TryGetValue(from, out var allowed) && allowed.Contains(to);

    /// <summary>The moves available from a status, so the UI can offer exactly those buttons.</summary>
    public static IReadOnlyList<CaseStatus> NextStatuses(CaseStatus from) =>
        Transitions.TryGetValue(from, out var allowed) ? allowed : Array.Empty<CaseStatus>();
}
