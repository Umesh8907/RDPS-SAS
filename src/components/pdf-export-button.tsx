"use client"

import { Button } from "@/components/ui/button"
import { FileDown } from "lucide-react"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

interface PdfExportButtonProps {
    title: string
    fileName: string
    columns: string[]
    data: (string | number)[][]
    orientation?: "portrait" | "landscape"
}

export function PdfExportButton({ title, fileName, columns, data, orientation = "portrait" }: PdfExportButtonProps) {
    const handleExport = () => {
        const doc = new jsPDF({ orientation })

        doc.setFontSize(18)
        doc.text(title, 14, 22)

        doc.setFontSize(11)
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 30)

        autoTable(doc, {
            head: [columns],
            body: data,
            startY: 35,
            theme: 'striped',
            headStyles: { fillColor: [22, 163, 74] }, // Green header
            styles: { fontSize: orientation === "landscape" ? 8 : 10 } // Smaller font for wide tables
        })

        doc.save(`${fileName}.pdf`)
    }

    return (
        <Button variant="outline" onClick={handleExport}>
            <FileDown className="mr-2 h-4 w-4" />
            Export PDF
        </Button>
    )
}
