"use client";

import { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  color?: string;
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  trend,
  color = "text-primary",
}: StatsCardProps) {
  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-text-secondary text-sm">{title}</p>
          <p className="font-heading text-2xl font-bold text-text-primary mt-1">
            {value}
          </p>
          {trend && (
            <p className="text-accent text-xs mt-1">{trend}</p>
          )}
        </div>
        <div
          className={`w-10 h-10 rounded-input bg-primary-glow flex items-center justify-center ${color}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </Card>
  );
}
