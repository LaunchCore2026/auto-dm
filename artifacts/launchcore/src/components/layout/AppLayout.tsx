import { SidebarProvider, Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, MessageSquare, Users, GitMerge, Settings, MessageCircle, HelpCircle, Plug, SlidersHorizontal, BookOpen } from "lucide-react";
import React from "react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Inbox", href: "/inbox", icon: MessageSquare },
  { name: "Leads", href: "/leads", icon: Users },
  { name: "Qualification", href: "/qualification", icon: SlidersHorizontal },
  { name: "Automations", href: "/automations", icon: GitMerge },
  { name: "Sequences", href: "/followup-sequences", icon: MessageCircle },
  { name: "Knowledge Base", href: "/knowledge-base", icon: BookOpen },
  { name: "Chat Widget", href: "/chat-widget", icon: HelpCircle },
  { name: "Integrations", href: "/integrations", icon: Plug },
  { name: "AI Settings", href: "/ai-settings", icon: Settings },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Sidebar className="border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
          <SidebarContent>
            <div className="p-4 py-6">
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-white" />
                </div>
                LaunchCore
              </h1>
            </div>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navigation.map((item) => (
                    <SidebarMenuItem key={item.name}>
                      <SidebarMenuButton asChild isActive={location === item.href} className="text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent">
                        <Link href={item.href} className="flex items-center gap-3 w-full">
                          <item.icon className="h-4 w-4" />
                          <span>{item.name}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <main className="flex-1 flex flex-col h-screen overflow-hidden">
          <div className="flex-1 overflow-y-auto">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
