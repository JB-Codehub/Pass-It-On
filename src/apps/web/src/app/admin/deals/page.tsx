import { cookies } from "next/headers";
import { redirect, forbidden } from "next/navigation";
import Link from "next/link";
import {
  DealReview,
  type DisputeCase,
} from "../../../features/administration/deal-review";
import { displayTime } from "../../../features/listings/pickup";

export default async function DealOversight({
  searchParams,
}: {
  searchParams: Promise<{ case?: string }>;
}) {
  const { case: caseId } = await searchParams;
  const session = (await cookies()).get("pio_session");
  if (!session) redirect("/login");
  const url = new URL(
    "/api/v1/workspace",
    process.env.PIO_API_ORIGIN ?? "http://127.0.0.1:3002",
  );
  url.searchParams.set("mode", "deals");
  if (caseId) url.searchParams.set("case", caseId);
  const response = await fetch(url, {
    cache: "no-store",
    headers: { Cookie: "pio_session=" + session.value },
  });
  if (response.status === 401) redirect("/login");
  if (response.status === 403 || response.status === 400) forbidden();
  if (!response.ok) throw new Error("Deal oversight is unavailable.");
  const {
    cases,
    csrf,
    platform,
    grants,
  }: {
    cases: DisputeCase[];
    csrf: string;
    platform: boolean;
    grants: string[];
  } = await response.json();
  const activeCase = caseId && cases[0];
  return (
    <main className="portal dealOversight">
      <Link href={activeCase ? "/admin/deals" : "/admin"}>
        {activeCase ? "Back to deal oversight" : "Back to administration"}
      </Link>
      <h1>{activeCase ? activeCase.title : "Deal oversight"}</h1>
      {activeCase ? (
        <DealReview
          key={activeCase.id}
          item={activeCase}
          csrf={csrf}
          canRelease={
            activeCase.status === "ESCALATED"
              ? platform
              : grants.includes(activeCase.community_id)
          }
          canEscalate={
            grants.includes(activeCase.community_id) &&
            activeCase.status === "OPEN"
          }
        />
      ) : (
        <>
          <p>
            Review problems that buyers or sellers report during a handover.
          </p>
          <p>
            Open a case to read the report and relevant messages. Community
            Admins can release a reservation or escalate the dispute. Super
            Admins can review escalated cases.
          </p>
          {!cases.length ? (
            <p className="shopEmpty">No handover disputes to review.</p>
          ) : (
            <ul className="dealQueue">
              {cases.map((item) => (
                <li className="demoRow" key={item.id}>
                  <div>
                    <strong>{item.title}</strong>
                    <small>
                      {item.community} · {displayTime(item.opened_at)}
                    </small>
                  </div>
                  <span className="statusPill">
                    {item.status === "OPEN"
                      ? "Under review"
                      : item.status === "ESCALATED"
                        ? "Escalated"
                        : "Released"}
                  </span>
                  <Link href={"/admin/deals?case=" + item.id}>
                    Review case
                    <span className="dealSrOnly"> for {item.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
