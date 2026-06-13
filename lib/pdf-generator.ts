import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"

interface Patient {
  name: string
  email: string
  phone: string
  age: string
  gender: string
  height: string
  weight: string
}

interface Meal {
  time: string
  name: string
  foods: string
  calories: string
  notes: string
}

interface DietPlan {
  name: string
  startDate: string
  endDate: string
  calories: string
  objective: string
  notes: string
  meals: Meal[]
}

export function generateDietPDF(diet: DietPlan, patient: Patient) {
  const doc = new jsPDF()

  // Colors
  const primaryColor: [number, number, number] = [87, 180, 162] // Teal
  const darkColor: [number, number, number] = [51, 51, 51]
  const lightGray: [number, number, number] = [245, 245, 245]

  let yPosition = 20

  // Header
  doc.setFillColor(...primaryColor)
  doc.rect(0, 0, 210, 40, "F")

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(24)
  doc.setFont("helvetica", "bold")
  doc.text("NutriTrack", 105, 18, { align: "center" })

  doc.setFontSize(14)
  doc.setFont("helvetica", "normal")
  doc.text("Plan Alimenticio Personalizado", 105, 30, { align: "center" })

  yPosition = 55

  // Patient Information
  doc.setTextColor(...darkColor)
  doc.setFontSize(16)
  doc.setFont("helvetica", "bold")
  doc.text("Información del Paciente", 20, yPosition)

  yPosition += 10

  doc.setFillColor(...lightGray)
  doc.rect(15, yPosition - 5, 180, 35, "F")

  doc.setFontSize(11)
  doc.setFont("helvetica", "normal")
  doc.text(`Nombre: ${patient.name}`, 20, yPosition)
  doc.text(`Edad: ${patient.age} años`, 120, yPosition)

  yPosition += 7
  doc.text(`Email: ${patient.email}`, 20, yPosition)
  doc.text(`Teléfono: ${patient.phone}`, 120, yPosition)

  yPosition += 7
  if (patient.height && patient.weight) {
    const bmi = (Number.parseFloat(patient.weight) / Math.pow(Number.parseFloat(patient.height) / 100, 2)).toFixed(1)
    doc.text(`Altura: ${patient.height} cm`, 20, yPosition)
    doc.text(`Peso: ${patient.weight} kg`, 80, yPosition)
    doc.text(`IMC: ${bmi}`, 140, yPosition)
  }

  yPosition += 15

  // Diet Plan Information
  doc.setFontSize(16)
  doc.setFont("helvetica", "bold")
  doc.text("Información del Plan", 20, yPosition)

  yPosition += 10

  doc.setFillColor(...lightGray)
  doc.rect(15, yPosition - 5, 180, 28, "F")

  doc.setFontSize(11)
  doc.setFont("helvetica", "normal")
  doc.text(`Plan: ${diet.name}`, 20, yPosition)
  doc.text(`Calorías diarias: ${diet.calories} kcal`, 120, yPosition)

  yPosition += 7
  const startDate = new Date(diet.startDate).toLocaleDateString("es-ES")
  const endDate = diet.endDate ? new Date(diet.endDate).toLocaleDateString("es-ES") : "Indefinido"
  doc.text(`Inicio: ${startDate}`, 20, yPosition)
  doc.text(`Fin: ${endDate}`, 120, yPosition)

  if (diet.objective) {
    yPosition += 7
    doc.text(`Objetivo: ${diet.objective}`, 20, yPosition)
  }

  yPosition += 15

  // Meals Section
  doc.setFontSize(16)
  doc.setFont("helvetica", "bold")
  doc.text("Plan de Comidas", 20, yPosition)

  yPosition += 8

  // Create meals data for the table
  diet.meals.forEach((meal, index) => {
    // Check if we need a new page
    if (yPosition > 250) {
      doc.addPage()
      yPosition = 20
    }

    // Meal header
    doc.setFillColor(...primaryColor)
    doc.rect(15, yPosition - 5, 180, 8, "F")

    doc.setTextColor(255, 255, 255)
    doc.setFontSize(12)
    doc.setFont("helvetica", "bold")
    doc.text(`${meal.name} - ${meal.time}`, 20, yPosition)
    doc.text(`${meal.calories} kcal`, 185, yPosition, { align: "right" })

    yPosition += 10

    // Meal content
    doc.setFillColor(...lightGray)
    const contentHeight = 20 + (meal.notes ? 7 : 0)
    doc.rect(15, yPosition - 5, 180, contentHeight, "F")

    doc.setTextColor(...darkColor)
    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    doc.text("Alimentos:", 20, yPosition)

    doc.setFont("helvetica", "normal")
    const foodLines = doc.splitTextToSize(meal.foods, 165)
    doc.text(foodLines, 20, yPosition + 5)

    yPosition += 5 + foodLines.length * 5

    if (meal.notes) {
      doc.setFont("helvetica", "bold")
      doc.text("Notas:", 20, yPosition)
      doc.setFont("helvetica", "normal")
      const notesLines = doc.splitTextToSize(meal.notes, 165)
      doc.text(notesLines, 20, yPosition + 5)
      yPosition += 5 + notesLines.length * 5
    }

    yPosition += 8
  })

  // Additional Notes
  if (diet.notes) {
    if (yPosition > 240) {
      doc.addPage()
      yPosition = 20
    }

    doc.setFontSize(16)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(...darkColor)
    doc.text("Notas Adicionales", 20, yPosition)

    yPosition += 10

    doc.setFillColor(...lightGray)
    const notesLines = doc.splitTextToSize(diet.notes, 165)
    const notesHeight = notesLines.length * 5 + 10
    doc.rect(15, yPosition - 5, 180, notesHeight, "F")

    doc.setFontSize(10)
    doc.setFont("helvetica", "normal")
    doc.text(notesLines, 20, yPosition)
  }

  // Footer on all pages
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(9)
    doc.setTextColor(150, 150, 150)
    doc.setFont("helvetica", "normal")
    doc.text(`Generado por NutriTrack - ${new Date().toLocaleDateString("es-ES")}`, 105, 290, { align: "center" })
    doc.text(`Página ${i} de ${pageCount}`, 185, 290, { align: "right" })
  }

  // Save the PDF
  const fileName = `${diet.name.replace(/[^a-z0-9]/gi, "_")}_${patient.name.replace(/[^a-z0-9]/gi, "_")}.pdf`
  doc.save(fileName)
}

export function generateProgressReportPDF(patient: Patient, progressData: any[]) {
  const doc = new jsPDF()

  const primaryColor: [number, number, number] = [87, 180, 162]
  const darkColor: [number, number, number] = [51, 51, 51]
  const lightGray: [number, number, number] = [245, 245, 245]

  let yPosition = 20

  // Header
  doc.setFillColor(...primaryColor)
  doc.rect(0, 0, 210, 40, "F")

  doc.setTextColor(255, 255, 255)
  doc.setFontSize(24)
  doc.setFont("helvetica", "bold")
  doc.text("NutriTrack", 105, 18, { align: "center" })

  doc.setFontSize(14)
  doc.setFont("helvetica", "normal")
  doc.text("Reporte de Progreso", 105, 30, { align: "center" })

  yPosition = 55

  // Patient Information
  doc.setTextColor(...darkColor)
  doc.setFontSize(16)
  doc.setFont("helvetica", "bold")
  doc.text("Información del Paciente", 20, yPosition)

  yPosition += 10

  doc.setFillColor(...lightGray)
  doc.rect(15, yPosition - 5, 180, 20, "F")

  doc.setFontSize(11)
  doc.setFont("helvetica", "normal")
  doc.text(`Nombre: ${patient.name}`, 20, yPosition)
  doc.text(`Edad: ${patient.age} años`, 120, yPosition)

  yPosition += 7
  doc.text(`Email: ${patient.email}`, 20, yPosition)

  yPosition += 15

  // Progress Summary
  if (progressData.length > 0) {
    const sortedData = [...progressData].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    const firstEntry = sortedData[0]
    const lastEntry = sortedData[sortedData.length - 1]

    if (firstEntry.weight && lastEntry.weight) {
      const weightChange = (Number.parseFloat(lastEntry.weight) - Number.parseFloat(firstEntry.weight)).toFixed(1)
      const weightChangeText = Number.parseFloat(weightChange) >= 0 ? `+${weightChange} kg` : `${weightChange} kg`

      doc.setFontSize(16)
      doc.setFont("helvetica", "bold")
      doc.text("Resumen de Progreso", 20, yPosition)

      yPosition += 10

      doc.setFillColor(...lightGray)
      doc.rect(15, yPosition - 5, 180, 20, "F")

      doc.setFontSize(11)
      doc.setFont("helvetica", "normal")
      doc.text(`Peso inicial: ${firstEntry.weight} kg`, 20, yPosition)
      doc.text(`Peso actual: ${lastEntry.weight} kg`, 80, yPosition)
      doc.text(`Cambio: ${weightChangeText}`, 140, yPosition)

      yPosition += 7

      if (patient.height) {
        const initialBMI = (
          Number.parseFloat(firstEntry.weight) / Math.pow(Number.parseFloat(patient.height) / 100, 2)
        ).toFixed(1)
        const currentBMI = (
          Number.parseFloat(lastEntry.weight) / Math.pow(Number.parseFloat(patient.height) / 100, 2)
        ).toFixed(1)
        doc.text(`IMC inicial: ${initialBMI}`, 20, yPosition)
        doc.text(`IMC actual: ${currentBMI}`, 80, yPosition)
      }

      yPosition += 15
    }
  }

  // Progress Table
  doc.setFontSize(16)
  doc.setFont("helvetica", "bold")
  doc.text("Registros de Progreso", 20, yPosition)

  yPosition += 8

  if (progressData.length === 0) {
    doc.setFontSize(11)
    doc.setFont("helvetica", "normal")
    doc.text("No hay registros de progreso disponibles.", 20, yPosition)
  } else {
    const tableData = progressData
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map((entry) => {
        const bmi =
          entry.weight && patient.height
            ? (Number.parseFloat(entry.weight) / Math.pow(Number.parseFloat(patient.height) / 100, 2)).toFixed(1)
            : "-"

        return [
          new Date(entry.date).toLocaleDateString("es-ES"),
          entry.weight || "-",
          bmi,
          entry.caloriesConsumed || "-",
          entry.satisfactionLevel || "-",
          entry.notes || "-",
        ]
      })

    autoTable(doc, {
      startY: yPosition,
      head: [["Fecha", "Peso (kg)", "IMC", "Calorías", "Satisfacción", "Notas"]],
      body: tableData,
      theme: "grid",
      headStyles: {
        fillColor: primaryColor,
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 10,
      },
      bodyStyles: {
        fontSize: 9,
      },
      alternateRowStyles: {
        fillColor: lightGray,
      },
      columnStyles: {
        0: { cellWidth: 25 },
        1: { cellWidth: 20 },
        2: { cellWidth: 20 },
        3: { cellWidth: 25 },
        4: { cellWidth: 25 },
        5: { cellWidth: "auto" },
      },
    })
  }

  // Footer
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(9)
    doc.setTextColor(150, 150, 150)
    doc.setFont("helvetica", "normal")
    doc.text(`Generado por NutriTrack - ${new Date().toLocaleDateString("es-ES")}`, 105, 290, { align: "center" })
    doc.text(`Página ${i} de ${pageCount}`, 185, 290, { align: "right" })
  }

  // Save the PDF
  const fileName = `Reporte_Progreso_${patient.name.replace(/[^a-z0-9]/gi, "_")}.pdf`
  doc.save(fileName)
}
