import { describe, expect, it } from "vitest";
import {
  JOB_STATUSES,
  KANBAN_COLUMNS,
  isResponseStatus,
  startsFollowUps,
  statusGroup,
  stopsFollowUps,
} from "./status";

describe("status semantics", () => {
  it("has the 15 required statuses", () => {
    expect(JOB_STATUSES).toHaveLength(15);
  });

  it("an automatic acknowledgement is not a response", () => {
    expect(isResponseStatus("application_received")).toBe(false);
    expect(statusGroup("application_received")).toBe("noResponse");
  });

  it("classifies each status into exactly one group", () => {
    expect(statusGroup("saved")).toBe("saved");
    expect(statusGroup("phone_interview")).toBe("active");
    expect(statusGroup("offer")).toBe("offer");
    expect(statusGroup("rejected")).toBe("rejected");
    expect(statusGroup("withdrawn")).toBe("closed");
    expect(statusGroup("closed")).toBe("closed");
  });

  it("follow-ups start on submission and stop on any response or closure", () => {
    expect(startsFollowUps("applied")).toBe(true);
    expect(startsFollowUps("initial_contact")).toBe(false);
    expect(stopsFollowUps("rejected")).toBe(true);
    expect(stopsFollowUps("initial_contact")).toBe(true);
    expect(stopsFollowUps("withdrawn")).toBe(true);
    expect(stopsFollowUps("waiting_response")).toBe(false);
  });

  it("kanban columns cover every status exactly once", () => {
    const all = KANBAN_COLUMNS.flatMap((c) => c.statuses).sort();
    expect(all).toEqual([...JOB_STATUSES].sort());
  });
});
