"use client";

import { TopBar } from "@/components/dashboard/TopBar";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Check, Zap, Crown, Building2 } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    icon: Zap,
    features: [
      "5 content generations / day",
      "Basic AI humanizer",
      "Keyword research (10/day)",
      "Content history",
    ],
    current: true,
    variant: "secondary" as const,
  },
  {
    name: "Pro",
    price: "$19",
    period: "/month",
    icon: Crown,
    features: [
      "Unlimited generations",
      "Priority humanizer",
      "Unlimited keyword research",
      "SEO optimizer",
      "Analytics dashboard",
    ],
    current: false,
    variant: "primary" as const,
  },
  {
    name: "Business",
    price: "$49",
    period: "/month",
    icon: Building2,
    features: [
      "Everything in Pro",
      "Team collaboration",
      "API access",
      "Custom templates",
      "Priority support",
    ],
    current: false,
    variant: "secondary" as const,
  },
];

export default function BillingPage() {
  return (
    <>
      <TopBar title="Billing & Plans" />
      <div className="p-4 md:p-6 max-w-5xl">
        <p className="text-text-secondary text-sm mb-6">
          Choose the plan that fits your content workflow.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const Icon = plan.icon;
            return (
              <Card
                key={plan.name}
                elevated={plan.name === "Pro"}
                className={`relative ${plan.name === "Pro" ? "border-primary/40" : ""}`}
              >
                {plan.current && (
                  <Badge
                    variant="primary"
                    className="absolute -top-2.5 right-4"
                  >
                    Current Plan
                  </Badge>
                )}
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <h3 className="font-heading text-lg text-text-primary">
                    {plan.name}
                  </h3>
                </div>
                <div className="mb-4">
                  <span className="font-heading text-3xl font-bold text-text-primary">
                    {plan.price}
                  </span>
                  <span className="text-text-muted text-sm">{plan.period}</span>
                </div>
                <ul className="space-y-2 mb-6">
                  {plan.features.map((f) => (
                    <li
                      key={f}
                      className="flex items-start gap-2 text-sm text-text-secondary"
                    >
                      <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Button
                  variant={plan.variant}
                  fullWidth
                  disabled={plan.current}
                >
                  {plan.current ? "Current Plan" : `Upgrade to ${plan.name}`}
                </Button>
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}
