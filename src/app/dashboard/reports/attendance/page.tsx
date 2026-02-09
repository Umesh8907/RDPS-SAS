import { auth } from "@/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { prisma } from "@/lib/prisma"
import { SalaryFilter } from "../../salary/salary-filter"
import { startOfMonth, endOfMonth, getDaysInMonth } from "date-fns"
import { PdfExportButton } from "@/components/pdf-export-button"

export default async function AttendanceReportPage({
    searchParams,
}: {
    searchParams?: Promise<{
        siteId?: string,
        month?: string,
        year?: string
    }>
}) {
    const session = await auth()
    const role = session?.user.role
    const userId = session?.user.id

    const params = await searchParams

    // 1. Determine Access
    let sites: { id: string, name: string }[] = []

    if (role === "SUPERVISOR") {
        const managedSite = await prisma.site.findFirst({
            where: { supervisorId: userId },
            select: { id: true, name: true }
        })
        if (managedSite) sites = [managedSite]
    } else if (role === "ADMIN") {
        sites = await prisma.site.findMany({ select: { id: true, name: true } })
    }

    const siteId = params?.siteId || (sites.length > 0 ? sites[0].id : "")

    // Date Range
    const now = new Date()
    const year = parseInt(params?.year || now.getFullYear().toString())
    const month = parseInt(params?.month || (now.getMonth() + 1).toString())

    const startDate = startOfMonth(new Date(year, month - 1))
    const endDate = endOfMonth(new Date(year, month - 1))
    const daysInMonth = getDaysInMonth(startDate)

    // Create array of days [1, 2, ... 31]
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)

    // 2. Fetch Data
    let reportData: any[] = []
    let siteName = ""

    if (siteId) {
        const site = sites.find(s => s.id === siteId)
        siteName = site ? site.name : ""

        const labourers = await prisma.labour.findMany({
            where: { siteId },
            orderBy: { name: "asc" }
        })

        const attendance = await prisma.attendance.findMany({
            where: {
                siteId,
                date: { gte: startDate, lte: endDate }
            }
        })

        reportData = labourers.map(l => {
            const myAttendance = attendance.filter(a => a.labourId === l.id)

            // Map attendance to days
            const dailyStatus: Record<number, string> = {}
            let totalPresent = 0

            myAttendance.forEach(a => {
                const day = new Date(a.date).getDate()
                // Value: 1 = P, 0.5 = H, else show value?
                let status = "-"
                if (a.value === 1) status = "P"
                else if (a.value === 0.5) status = "H"
                else if (a.value > 0) status = a.value.toString()

                dailyStatus[day] = status
                totalPresent += a.value
            })

            return {
                id: l.id,
                name: l.name,
                dailyStatus,
                totalPresent
            }
        })
    }

    // PDF Prep
    const pdfColumns = ["Name", ...days.map(d => d.toString()), "Total"]
    const pdfData = reportData.map(row => {
        const dayValues = days.map(d => row.dailyStatus[d] || "-")
        return [row.name, ...dayValues, row.totalPresent.toString()]
    })

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:hidden">
                <h2 className="text-3xl font-bold tracking-tight">Attendance Register</h2>
                <div className="flex gap-2 flex-wrap">
                    <SalaryFilter sites={sites} />
                    {reportData.length > 0 && (
                        <PdfExportButton
                            title={`Attendance Register - ${siteName} - ${startDate.toLocaleString('default', { month: 'long', year: 'numeric' })}`}
                            fileName={`attendance_${year}_${month}`}
                            columns={pdfColumns}
                            data={pdfData}
                            orientation="landscape"
                        />
                    )}
                </div>
            </div>

            <Card className="overflow-x-auto">
                <CardHeader>
                    <CardTitle>
                        {startDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Table className="min-w-[1200px]">
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[150px] sticky left-0 bg-background z-10">Name</TableHead>
                                {days.map(d => (
                                    <TableHead key={d} className="w-[30px] p-1 text-center text-xs">{d}</TableHead>
                                ))}
                                <TableHead className="w-[60px] text-center font-bold">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reportData.map((row) => (
                                <TableRow key={row.id}>
                                    <TableCell className="font-medium sticky left-0 bg-background z-10">{row.name}</TableCell>
                                    {days.map(d => {
                                        const status = row.dailyStatus[d]
                                        let color = ""
                                        if (status === "P") color = "text-green-600 font-bold"
                                        else if (status === "H") color = "text-yellow-600"

                                        return (
                                            <TableCell key={d} className={`p-1 text-center text-xs ${color}`}>
                                                {status || "-"}
                                            </TableCell>
                                        )
                                    })}
                                    <TableCell className="text-center font-bold">{row.totalPresent}</TableCell>
                                </TableRow>
                            ))}
                            {reportData.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={days.length + 2} className="text-center h-24 text-muted-foreground">
                                        {siteId ? "No data available." : "Select a site."}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
