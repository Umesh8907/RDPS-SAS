import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { FileText, Banknote, Users } from "lucide-react"

export default function ReportsPage() {
    return (
        <div className="flex flex-col gap-4">
            <h2 className="text-3xl font-bold tracking-tight">Reports</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Attendance Register
                        </CardTitle>
                        <CardDescription>
                            Monthly view of labour attendance with daily status.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Link href="/dashboard/reports/attendance">
                            <Button className="w-full">View Report</Button>
                        </Link>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Banknote className="h-5 w-5" />
                            Salary Sheet
                        </CardTitle>
                        <CardDescription>
                            Monthly salary breakdown including advances and net payable.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Link href="/dashboard/salary">
                            <Button className="w-full" variant="outline">Go to Salaries</Button>
                        </Link>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            Expense Report
                        </CardTitle>
                        <CardDescription>
                            Detailed breakdown of site expenses.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Link href="/dashboard/reports/expenses">
                            <Button className="w-full" variant="outline">View Expenses</Button>
                        </Link>
                    </CardContent>
                </Card>

            </div>
        </div>
    )
}
