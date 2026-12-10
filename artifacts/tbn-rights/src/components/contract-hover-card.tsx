import { useState, type ReactNode } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import {
  getContract,
  getGetContractQueryKey,
  getContent,
  getGetContentQueryKey,
  listContractAttachments,
  getListContractAttachmentsQueryKey,
  type Contract,
  type ContentItem,
} from "@workspace/api-client-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Badge } from "@/components/ui/badge";
import { format, parseISO } from "date-fns";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/auth";
import { contractTerritoryLabels, distributionLabel } from "@/lib/rights-options";

/** Linked titles fetched in full for the preview; the rest are listed by name only. */
const MAX_DETAILED_TITLES = 25;

const EMPTY = "—";

function fmtDate(value: string | null | undefined, pattern = "MMM d, yyyy") {
  if (!value) return null;
  try {
    return format(parseISO(value), pattern);
  } catch {
    return value;
  }
}

function humanize(value: string | null | undefined) {
  if (!value) return null;
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function list(values: readonly string[] | null | undefined, map: (value: string) => string = (value) => value) {
  return values && values.length ? values.map(map).join(", ") : null;
}

function yesNo(value: boolean | null | undefined) {
  if (value == null) return null;
  return value ? "Yes" : "No";
}

function titleRight(duration: number | null | undefined, term: string | null | undefined, customTerm: string | null | undefined) {
  if (term === "in_perpetuity") return "In Perpetuity";
  if (term === "no_rights") return "No Rights";
  if (!duration) return null;
  if (!term) return customTerm ? `${duration} ${customTerm}` : String(duration);
  const label = term === "months" ? "Month" : "Year";
  return `${duration} ${label}${duration === 1 ? "" : "s"}`;
}

function airings(amount: number | null | undefined) {
  return amount ? `${amount} airing${amount === 1 ? "" : "s"}` : null;
}

function Field({ label, value, wide }: { label: string; value: ReactNode; wide?: boolean }) {
  const empty = value == null || value === "";
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className={`mt-0.5 whitespace-pre-wrap break-words text-xs ${empty ? "text-slate-400" : "text-slate-800"}`}>
        {empty ? EMPTY : value}
      </dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-slate-100 pt-3">
      <h4 className="mb-2 text-xs font-semibold text-slate-900">{title}</h4>
      {children}
    </section>
  );
}

function ContentDetails({ item, seasons }: { item: ContentItem; seasons: Contract["selectedSeasons"] }) {
  const coveredSeasons = (seasons ?? []).filter((season) => season.contentItemId === item.id);
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
      <Field label="Source" value={item.contentSource === "tbn" ? "TBN Content" : item.contentSource === "third_party" ? "Third-Party Content" : null} />
      <Field label="TBN Media ID" value={item.tbnMediaId} />
      <Field label="Catalog Internal ID" value={item.catalogInternalId} />
      <Field label="Release Date" value={fmtDate(item.releaseDate)} />
      <Field label="Format" value={item.mediaFormat} />
      <Field label="Rating" value={item.contentRating} />
      <Field label="Genres" value={item.genres} wide />
      <Field label="Director" value={item.director} />
      <Field label="Actors" value={item.actors} />
      <Field label="Cleans" value={yesNo(item.hasCleans)} />
      <Field label="Captions" value={yesNo(item.hasCaptions)} />
      <Field label="Broadcast Rights" value={titleRight(item.broadcastRightsDuration, item.broadcastRightsTerm, item.broadcastRightsCustomTerm)} />
      <Field label="Broadcast Air Amount" value={airings(item.broadcastAirAmount)} />
      <Field label="International Rights" value={titleRight(item.internationalRightsDuration, item.internationalRightsTerm, item.internationalRightsCustomTerm)} />
      <Field label="International Air Amount" value={airings(item.internationalBroadcastAirAmount)} />
      <Field label="Digital Rights" value={titleRight(item.digitalRightsDuration, item.digitalRightsTerm, item.digitalRightsCustomTerm)} />
      <Field label="YouTube Rights" value={titleRight(item.youtubeRightsDuration, item.youtubeRightsTerm, item.youtubeRightsCustomTerm)} />
      {item.type === "TVSeries" && (
        <Field
          label="Seasons on this contract"
          wide
          value={coveredSeasons.length
            ? coveredSeasons
                .slice()
                .sort((a, b) => a.seasonNumber - b.seasonNumber)
                .map((season) => `Season ${season.seasonNumber}${season.title ? ` (${season.title})` : ""}`)
                .join(", ")
            : `All seasons (${item.seasons?.length ?? 0} in catalog)`}
        />
      )}
      <Field label="Description" value={item.description} wide />
      <Field label="Notes" value={item.notes} wide />
    </dl>
  );
}

function ContractPreview({ contractId }: { contractId: string }) {
  const { user } = useAuth();
  const canSeeFinancials = user?.role === "admin" || user?.role === "content_admin" || user?.role === "finance";

  const contractQuery = useQuery({
    queryKey: getGetContractQueryKey(contractId),
    queryFn: ({ signal }) => getContract(contractId, { signal }),
    staleTime: 60_000,
  });
  const attachmentsQuery = useQuery({
    queryKey: getListContractAttachmentsQueryKey(contractId),
    queryFn: ({ signal }) => listContractAttachments(contractId, { signal }),
    staleTime: 60_000,
  });

  const contract = contractQuery.data;
  const linked = contract?.contentItems ?? [];
  const detailed = linked.slice(0, MAX_DETAILED_TITLES);
  const contentQueries = useQueries({
    queries: detailed.map((item) => ({
      queryKey: getGetContentQueryKey(item.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => getContent(item.id, { signal }),
      staleTime: 60_000,
    })),
  });

  if (contractQuery.isLoading) {
    return (
      <div className="flex items-center gap-2 p-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading contract…
      </div>
    );
  }
  if (contractQuery.isError || !contract) {
    return <p className="p-2 text-sm text-red-600">Could not load this contract.</p>;
  }

  const ri = contract.rightsInDetails;
  const ro = contract.rightsOutDetails;
  const territories = contractTerritoryLabels(contract.territories, contract.otherTerritories);
  const attachments = attachmentsQuery.data ?? [];

  return (
    <div className="space-y-3" data-testid={`hover-contract-${contract.id}`}>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-bold text-slate-900">{contract.partnerName || "Unknown Partner"}</h3>
          <Badge variant="outline" className={`text-[10px] capitalize ${contract.direction === "rights_in" ? "border-blue-200 bg-blue-50 text-blue-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
            {contract.direction.replace("_", " ")}
          </Badge>
          <Badge variant="outline" className="text-[10px]">{humanize(contract.status)}</Badge>
          {contract.archived && <Badge variant="secondary" className="text-[10px] uppercase">Archived</Badge>}
        </div>
        <p className="mt-0.5 font-mono text-[10px] text-slate-400">{contract.id}</p>
      </div>

      <Section title="Parties & Term">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
          <Field label="Licensor" value={contract.licensor} />
          <Field label="Licensee" value={contract.licensee} />
          <Field label="Start Date" value={fmtDate(contract.startDate)} />
          <Field
            label="End"
            value={contract.endType === "perpetuity"
              ? "In Perpetuity"
              : contract.endType === "auto_renew"
                ? `Auto-renew${contract.endDate ? ` (current term ends ${fmtDate(contract.endDate)})` : ""}`
                : fmtDate(contract.endDate)}
          />
          <Field label="Department Tags" value={list(contract.departmentTags)} />
          <Field label="Website" value={contract.websiteLink} />
        </dl>
      </Section>

      <Section title="Scope">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
          <Field label="Territories" value={territories.length ? territories.join(", ") : null} wide />
          <Field label="Distribution Types" value={list(contract.distributionTypes, distributionLabel)} wide />
          <Field label="Platform" value={contract.platform} />
          {contract.direction === "rights_out" && (
            <>
              <Field label="Exclusivity" value={humanize(ro?.exclusivity)} />
              <Field label="Auto-Renew" value={yesNo(ro?.autoRenew)} />
              <Field label="Has Amendment" value={yesNo(ro?.hasAmendment)} />
              <Field label="Reporting Frequency" value={humanize(ro?.reportingFrequency)} />
            </>
          )}
        </dl>
      </Section>

      {contract.direction === "rights_in" && (
        <Section title="Rights In Details">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Field label="Platforms" value={list(ri?.platforms)} wide />
            <Field label="YouTube Channel" value={ri?.youtubeChannel} />
            <Field label="Social Platforms" value={list(ri?.socialPlatforms)} />
            <Field label="Social Handle" value={ri?.socialHandle} />
            {Object.entries(ri?.socialAccounts ?? {}).map(([platform, account]) => (
              <Field key={platform} label={`${platform} Account`} value={String(account)} />
            ))}
            <Field
              label="Exclusivity"
              value={ri?.exclusivitySameAsDuration
                ? "Same as contract duration"
                : [fmtDate(ri?.exclusivityStartDate), fmtDate(ri?.exclusivityEndDate)].filter(Boolean).join(" – ") || null}
            />
            <Field label="Grant of Rights" value={ri?.grantOfRights} wide />
            <Field label="Marketing Rights" value={ri?.marketingRights} wide />
          </dl>
        </Section>
      )}

      {canSeeFinancials && (
        <Section title="Financials">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Field label="Royalty Type" value={humanize(contract.royaltyType)} />
            <Field label="Payment Terms" value={contract.paymentTerms ? contract.paymentTerms.replace("net_", "Net ") : null} />
            {contract.direction === "rights_out" && (
              <Field label="Min. Payment Threshold" value={ro?.minPaymentThreshold != null ? `$${ro.minPaymentThreshold}` : null} />
            )}
            <Field label="Royalty Details" value={contract.royaltyDetails} wide />
          </dl>
        </Section>
      )}

      <Section title={`Linked Content (${linked.length})`}>
        {linked.length === 0 ? (
          <p className="text-xs text-slate-400">No titles linked.</p>
        ) : (
          <div className="space-y-3">
            {linked.map((item, index) => {
              const query = index < MAX_DETAILED_TITLES ? contentQueries[index] : undefined;
              return (
                <div key={item.id} className="rounded-md border border-slate-200 bg-slate-50/60 p-2.5">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                    <Badge variant="outline" className="bg-white text-[10px]">{item.type.replace(/_/g, " ")}</Badge>
                    {item.year && <span className="text-[10px] text-slate-500">{item.year}</span>}
                  </div>
                  {query?.data ? (
                    <ContentDetails item={query.data} seasons={contract.selectedSeasons} />
                  ) : query?.isLoading ? (
                    <p className="flex items-center gap-1 text-[11px] text-slate-400"><Loader2 className="h-3 w-3 animate-spin" /> Loading title details…</p>
                  ) : query?.isError ? (
                    <p className="text-[11px] text-red-600">Could not load title details.</p>
                  ) : (
                    <p className="text-[11px] text-slate-400">Open the contract to see this title's details.</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>

      <Section title={`Amendments (${contract.amendments?.length ?? 0})`}>
        {contract.amendments?.length ? (
          <ul className="space-y-1.5">
            {contract.amendments.map((amendment) => (
              <li key={amendment.id} className="text-xs text-slate-700">
                <span className="font-medium">{fmtDate(amendment.date)}</span> — {amendment.description}
                {amendment.createdByName && <span className="text-slate-400"> (by {amendment.createdByName})</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-400">No amendments.</p>
        )}
      </Section>

      <Section title="Documents">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
          <Field label="Contract Document" value={contract.documentUrl ? "Uploaded" : null} />
          <Field
            label={`Attachments (${attachments.length})`}
            value={attachmentsQuery.isLoading ? "Loading…" : attachments.length ? attachments.map((file) => file.fileName).join(", ") : null}
          />
        </dl>
      </Section>

      <Section title="Notes">
        <p className={`whitespace-pre-wrap text-xs ${contract.notes ? "text-slate-800" : "text-slate-400"}`}>{contract.notes || EMPTY}</p>
      </Section>

      <p className="border-t border-slate-100 pt-2 text-[10px] text-slate-400">
        Created {fmtDate(contract.createdAt, "MMM d, yyyy h:mm a")}
        {contract.createdByName ? ` by ${contract.createdByName}` : ""}
        {contract.updatedAt ? ` · Updated ${fmtDate(contract.updatedAt, "MMM d, yyyy h:mm a")}` : ""}
      </p>
    </div>
  );
}

/**
 * Wraps a contract row (or any element) so hovering it shows a full preview of the
 * contract and its linked titles. Data loads only when the card opens.
 */
export function ContractHoverCard({ contractId, children }: { contractId: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <HoverCard open={open} onOpenChange={setOpen} openDelay={400} closeDelay={150}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent
        side="bottom"
        align="start"
        collisionPadding={16}
        className="max-h-[70vh] w-[min(640px,calc(100vw-2rem))] overflow-y-auto p-4"
        onClick={(event) => event.stopPropagation()}
      >
        {open && <ContractPreview contractId={contractId} />}
      </HoverCardContent>
    </HoverCard>
  );
}
