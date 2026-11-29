import * as React from "react";
import {
  BookOpen,
  Check,
  Copy,
  FileText,
  Lock,
  Sparkles,
} from "lucide-react";
import skillsBundle from "virtual:gtm-skills";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface SkillsViewProps {
  search: string;
}

export function SkillsView({ search }: SkillsViewProps) {
  const { skills, contextDocs } = skillsBundle;
  const [subtab, setSubtab] = React.useState<"skills" | "context">("skills");
  const [selectedSkillSlug, setSelectedSkillSlug] = React.useState<string>(
    skills[0]?.slug || ""
  );
  const [selectedContextSlug, setSelectedContextSlug] = React.useState<string>(
    contextDocs[0]?.slug || ""
  );
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  const filteredSkills = skills.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.systems.some((sys) => sys.toLowerCase().includes(q))
    );
  });

  const filteredContext = contextDocs.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.slug.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.body.toLowerCase().includes(q)
    );
  });

  const activeSkill =
    filteredSkills.find((s) => s.slug === selectedSkillSlug) ||
    filteredSkills[0] ||
    null;
  const activeContext =
    filteredContext.find((c) => c.slug === selectedContextSlug) ||
    filteredContext[0] ||
    null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard may be unavailable in non-secure contexts
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={subtab}
          onValueChange={(v) => setSubtab(v as "skills" | "context")}
        >
          <TabsList>
            <TabsTrigger value="skills" className="gap-1.5">
              <Sparkles className="size-3" />
              Skills ({filteredSkills.length})
            </TabsTrigger>
            <TabsTrigger value="context" className="gap-1.5">
              <BookOpen className="size-3" />
              Context ({filteredContext.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
          <Lock className="size-3" />
          Read-only · managed via git PRs &amp; CODEOWNERS
        </span>
      </div>

      {subtab === "skills" && (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left: Skill index */}
          <div className="space-y-2 lg:col-span-4">
            {filteredSkills.map((skill) => {
              const active = activeSkill?.slug === skill.slug;
              return (
                <button
                  key={skill.slug}
                  type="button"
                  onClick={() => setSelectedSkillSlug(skill.slug)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-foreground/40 bg-muted/40 shadow-2xs"
                      : "border-border bg-background hover:border-foreground/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">
                      {skill.name}
                    </span>
                    {skill.owner && (
                      <span className="text-[10.5px] text-muted-foreground">
                        {skill.owner}
                      </span>
                    )}
                  </div>
                  {skill.description && (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                      {skill.description}
                    </p>
                  )}
                  {skill.systems.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {skill.systems.map((sys) => (
                        <Badge
                          key={sys}
                          variant="outline"
                          className="px-1.5 py-0 text-[9.5px] font-normal"
                        >
                          {sys}
                        </Badge>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
            {filteredSkills.length === 0 && (
              <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                No skills match your filter.
              </div>
            )}
          </div>

          {/* Right: Read-only SKILL.md viewer */}
          <Card className="lg:col-span-8">
            {activeSkill ? (
              <>
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 border-b pb-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-sm">
                        {activeSkill.title}
                      </CardTitle>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {activeSkill.filePath}
                      </Badge>
                    </div>
                    {activeSkill.description && (
                      <p className="text-xs text-muted-foreground">
                        {activeSkill.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyText("raw", activeSkill.raw)}
                    >
                      {copiedKey === "raw" ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      {copiedKey === "raw" ? "Copied" : "Copy SKILL.md"}
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() =>
                        copyText(
                          "prompt",
                          `Save this as a skill named ${activeSkill.name}:\n\n${activeSkill.raw}`
                        )
                      }
                    >
                      {copiedKey === "prompt" ? (
                        <Check className="size-3" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      {copiedKey === "prompt" ? "Copied" : "Copy Grok Prompt"}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pt-4">
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border bg-muted/25 p-4 font-mono text-[11.5px] leading-relaxed text-foreground">
                    {activeSkill.body}
                  </pre>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span>
                      Team install: import this repo via{" "}
                      <code className="font-mono">
                        .cursor-plugin/marketplace.json
                      </code>{" "}
                      in Grok Dashboard → Plugins.
                    </span>
                    {activeSkill.owner && (
                      <span>Maintained by {activeSkill.owner}</span>
                    )}
                  </div>
                </CardContent>
              </>
            ) : (
              <CardContent className="p-6 text-xs text-muted-foreground">
                Select a skill to inspect.
              </CardContent>
            )}
          </Card>
        </div>
      )}

      {subtab === "context" && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {filteredContext.map((doc) => {
              const active = activeContext?.slug === doc.slug;
              return (
                <button
                  key={doc.slug}
                  type="button"
                  onClick={() => setSelectedContextSlug(doc.slug)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-foreground/40 bg-muted/40 shadow-2xs"
                      : "border-border bg-background hover:border-foreground/30"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">
                        {doc.title}
                      </div>
                      <div className="truncate font-mono text-[10px] text-muted-foreground">
                        {doc.filePath}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <Card className="lg:col-span-8">
            {activeContext ? (
              <>
                <CardHeader className="flex-row items-center justify-between gap-3 border-b pb-3">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm">
                      {activeContext.title}
                    </CardTitle>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {activeContext.filePath}
                    </Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyText("ctx", activeContext.raw)}
                  >
                    {copiedKey === "ctx" ? (
                      <Check className="size-3 text-emerald-600" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                    {copiedKey === "ctx" ? "Copied" : "Copy"}
                  </Button>
                </CardHeader>
                <CardContent className="pt-4">
                  <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border bg-muted/25 p-4 font-mono text-[11.5px] leading-relaxed text-foreground">
                    {activeContext.body}
                  </pre>
                </CardContent>
              </>
            ) : (
              <CardContent className="p-6 text-xs text-muted-foreground">
                Select a context document to view.
              </CardContent>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
