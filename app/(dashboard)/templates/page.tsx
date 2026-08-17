"use client";

import Link from "next/link";
import { TopBar } from "@/components/dashboard/TopBar";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import {
  FileText,
  ShoppingBag,
  Mail,
  Megaphone,
  BookOpen,
  Newspaper,
} from "lucide-react";

const templates = [
  {
    title: "Blog Post",
    description: "Long-form SEO article with headings and examples",
    tone: "Educational",
    words: 800,
    icon: FileText,
  },
  {
    title: "Product Description",
    description: "Persuasive copy for e-commerce listings",
    tone: "Persuasive",
    words: 300,
    icon: ShoppingBag,
  },
  {
    title: "Email Newsletter",
    description: "Engaging email for subscribers",
    tone: "Casual",
    words: 400,
    icon: Mail,
  },
  {
    title: "Social Media Caption",
    description: "Short catchy post for social platforms",
    tone: "Creative",
    words: 150,
    icon: Megaphone,
  },
  {
    title: "How-To Guide",
    description: "Step-by-step tutorial content",
    tone: "Educational",
    words: 1000,
    icon: BookOpen,
  },
  {
    title: "Press Release",
    description: "Professional announcement for media",
    tone: "Professional",
    words: 500,
    icon: Newspaper,
  },
];

export default function TemplatesPage() {
  return (
    <>
      <TopBar title="Templates" />
      <div className="p-4 md:p-6">
        <p className="text-text-secondary text-sm mb-6">
          Choose a template to start generating content faster.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((t) => {
            const Icon = t.icon;
            return (
              <Link key={t.title} href="/content">
                <Card className="hover:border-primary/40 transition-all cursor-pointer h-full">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-heading text-sm font-semibold text-text-primary">
                        {t.title}
                      </h3>
                      <p className="text-xs text-text-muted mt-1 leading-relaxed">
                        {t.description}
                      </p>
                      <div className="flex gap-1.5 mt-3">
                        <Badge variant="primary">{t.tone}</Badge>
                        <Badge>{t.words} words</Badge>
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
