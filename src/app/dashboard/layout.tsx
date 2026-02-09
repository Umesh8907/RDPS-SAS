import { auth, signOut } from "@/auth"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Menu, Package2, Users, HardHat, Calculator, Banknote, Truck, LayoutDashboard, LogOut } from "lucide-react"
import Link from "next/link"
import { redirect } from "next/navigation"

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const session = await auth()

    if (!session?.user) {
        redirect("/api/auth/signin")
    }

    const role = session.user.role

    const links = [
        { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
        { href: "/dashboard/sites", label: "Sites", icon: Package2, adminOnly: true },
        { href: "/dashboard/labour", label: "Labour", icon: Users },
        { href: "/dashboard/attendance", label: "Attendance", icon: HardHat },
        { href: "/dashboard/expenses", label: "Expenses", icon: Banknote },
        { href: "/dashboard/machinery", label: "Machinery", icon: Truck },
        { href: "/dashboard/reports", label: "Reports", icon: Calculator, adminOnly: true },
    ]

    const filteredLinks = links.filter(link => !link.adminOnly || role === "ADMIN")

    return (
        <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
            <div className="hidden border-r bg-muted/40 md:block">
                <div className="flex h-full max-h-screen flex-col gap-2">
                    <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
                        <Link href="/" className="flex items-center gap-2 font-semibold">
                            <Package2 className="h-6 w-6" />
                            <span className="">Contractor App</span>
                        </Link>
                    </div>
                    <div className="flex-1">
                        <nav className="grid items-start px-2 text-sm font-medium lg:px-4">
                            {filteredLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary"
                                >
                                    <link.icon className="h-4 w-4" />
                                    {link.label}
                                </Link>
                            ))}
                        </nav>
                    </div>
                    <div className="mt-auto p-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                            <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center">
                                {session.user.name?.[0] || "U"}
                            </div>
                            <div>
                                <p className="font-medium text-foreground">{session.user.name}</p>
                                <p className="text-xs">{session.user.role}</p>
                            </div>
                        </div>
                        <form action={async () => {
                            "use server"
                            await signOut()
                        }}>
                            <Button size="sm" variant="outline" className="w-full justify-start gap-2">
                                <LogOut className="h-4 w-4" />
                                Sign Out
                            </Button>
                        </form>
                    </div>
                </div>
            </div>
            <div className="flex flex-col">
                <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button
                                variant="outline"
                                size="icon"
                                className="shrink-0 md:hidden"
                            >
                                <Menu className="h-5 w-5" />
                                <span className="sr-only">Toggle navigation menu</span>
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="flex flex-col">
                            <nav className="grid gap-2 text-lg font-medium">
                                <Link
                                    href="#"
                                    className="flex items-center gap-2 text-lg font-semibold"
                                >
                                    <Package2 className="h-6 w-6" />
                                    <span className="sr-only">Contractor App</span>
                                </Link>
                                {filteredLinks.map((link) => (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        className="mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground"
                                    >
                                        <link.icon className="h-5 w-5" />
                                        {link.label}
                                    </Link>
                                ))}
                            </nav>
                        </SheetContent>
                    </Sheet>
                    <div className="w-full flex-1">
                        {/* Breadcrumbs or Title could go here */}
                        <h1 className="text-lg font-semibold">Dashboard</h1>
                    </div>

                </header>
                <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
                    {children}
                </main>
            </div>
        </div>
    )
}
