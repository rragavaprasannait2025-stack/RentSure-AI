import { Car, RefreshCw } from "lucide-react";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { EmptyState } from "../../components/common/EmptyState";
import { RecommendationCard } from "./RecommendationCard";

export function RecommendationList({
  data,
  loading = false,
  error = null,
  onRetry,
}) {
  if (loading) {
    return (
      <Card className="p-8 text-center text-sm text-[#64748B]">
        Searching live vehicle inventory and computing server pricing...
      </Card>
    );
  }

  if (error) {
    return (
      <AlertBanner tone="danger" title="Recommendation Search Failed">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>{error}</span>
          {onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </Button>
          )}
        </div>
      </AlertBanner>
    );
  }

  if (!data) return null;

  const recommendations = data.recommendations || [];
  const alternatives = data.alternatives || [];

  return (
    <div className="space-y-4">
      <AlertBanner
        tone={recommendations.length > 0 ? "success" : "info"}
        title={
          recommendations.length > 0
            ? `${recommendations.length} Exact Match${recommendations.length === 1 ? "" : "es"} Found`
            : "Closest Fleet Alternatives"
        }
      >
        {data.summary}
      </AlertBanner>

      {recommendations.length > 0 ? (
        <div className="space-y-4">
          {recommendations.map((item) => (
            <RecommendationCard key={item.vehicle.id} item={item} />
          ))}
        </div>
      ) : alternatives.length > 0 ? (
        <div className="space-y-4">
          {alternatives.map((item) => (
            <RecommendationCard key={item.vehicle.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Car}
          title="No suitable vehicles available"
          description="No vehicles in the active RentSure AI fleet matched your passenger or date requirements. Try broadening your criteria."
        />
      )}

      {data.scoring_methodology && (
        <p className="text-[11px] text-[#64748B]">{data.scoring_methodology}</p>
      )}
    </div>
  );
}
