import { auth } from "@/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { prisma } from "@/lib/prisma"
import { Banknote, HardHat, Package2, Users } from "lucide-react"

export default async function DashboardPage() {
    const session = await auth()

    // Fetch Stats based on Role
    const role = session?.user?.role
    const userId = session?.user?.id

    let siteCount = 0
    let labourCount = 0
    let todayAttendance = 0
    let totalExpenses = 0

    if (role === "ADMIN") {
        siteCount = await prisma.site.count()
        labourCount = await prisma.labour.count()

        // Expenses this month
        const startOfMonth = new Date()
        startOfMonth.setDate(1)
        startOfMonth.setHours(0, 0, 0, 0)

        const expenseAgg = await prisma.expense.aggregate({
            _sum: { amount: true },
            where: { date: { gte: startOfMonth } }
        })
        totalExpenses = expenseAgg._sum.amount || 0

        // Attendance today
        const startOfDay = new Date()
        startOfDay.setHours(0, 0, 0, 0)
        todayAttendance = await prisma.attendance.count({
            where: { date: { gte: startOfDay } }
        })

    } else if (role === "SUPERVISOR" && userId) {
        const managedSite = await prisma.site.findFirst({
            where: { supervisorId: userId }
        })

        if (managedSite) {
            siteCount = 1
            labourCount = await prisma.labour.count({
                where: { siteId: managedSite.id }
            })

            const startOfMonth = new Date()
            startOfMonth.setDate(1)
            startOfMonth.setHours(0, 0, 0, 0)

            const expenseAgg = await prisma.expense.aggregate({
                _sum: { amount: true },
                where: {
                    siteId: managedSite.id,
                    date: { gte: startOfMonth }
                }
            })
            totalExpenses = expenseAgg._sum.amount || 0

            const startOfDay = new Date()
            startOfDay.setHours(0, 0, 0, 0)
            todayAttendance = await prisma.attendance.count({
                where: {
                    siteId: managedSite.id,
                    date: { gte: startOfDay }
                }
            })
        }
    }

    return (
        <div className="flex flex-col gap-4">
            <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Sites
                        </CardTitle>
                        <Package2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{siteCount}</div>
                        <p className="text-xs text-muted-foreground">
                            {role === "ADMIN" ? "Active construction sites" : "Assigned Site"}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Labour
                        </CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{labourCount}</div>
                        <p className="text-xs text-muted-foreground">
                            {role === "ADMIN" ? "Across all sites" : "On your site"}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Attendance Today
                        </CardTitle>
                        <HardHat className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{todayAttendance}</div>
                        <p className="text-xs text-muted-foreground">
                            Marked present today
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Expenses (MTD)
                        </CardTitle>
                        <Banknote className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹{totalExpenses.toFixed(2)}</div>
                        <p className="text-xs text-muted-foreground">
                            From {new Date().toLocaleString('default', { month: 'long' })} 1st
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
