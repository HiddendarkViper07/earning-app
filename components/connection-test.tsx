"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, Loader2 } from "lucide-react"

export default function ConnectionTest() {
  const [connectionStatus, setConnectionStatus] = useState<"testing" | "success" | "error">("testing")
  const [tables, setTables] = useState<string[]>([])
  const [adminExists, setAdminExists] = useState(false)
  const [error, setError] = useState<string>("")

  useEffect(() => {
    testConnection()
  }, [])

  const testConnection = async () => {
    try {
      setConnectionStatus("testing")
      setError("")

      // Test basic connection
      const { data, error: connectionError } = await supabase
        .from("information_schema.tables")
        .select("table_name")
        .eq("table_schema", "public")

      if (connectionError) {
        throw new Error(`Connection failed: ${connectionError.message}`)
      }

      // Check if our tables exist
      const tableNames = data?.map((t: any) => t.table_name) || []
      setTables(tableNames)

      // Check if admin user exists
      if (tableNames.includes("users")) {
        const { data: adminData } = await supabase
          .from("users")
          .select("email")
          .eq("email", "admin1@gmail.com")
          .single()

        setAdminExists(!!adminData)
      }

      setConnectionStatus("success")
    } catch (err: any) {
      setError(err.message)
      setConnectionStatus("error")
    }
  }

  const createAdminUser = async () => {
    try {
      const { error } = await supabase.from("users").insert({
        email: "admin1@gmail.com",
        full_name: "Master Admin",
        phone: "+1234567890",
        referral_code: "ADMIN001",
        wallet_balance: 0.0,
        total_earned: 0.0,
        is_member: true,
        is_admin: true,
      })

      if (error) throw error

      setAdminExists(true)
      alert("Admin user created successfully!")
    } catch (err: any) {
      alert(`Failed to create admin: ${err.message}`)
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          {connectionStatus === "testing" && <Loader2 className="w-5 h-5 animate-spin" />}
          {connectionStatus === "success" && <CheckCircle className="w-5 h-5 text-green-600" />}
          {connectionStatus === "error" && <XCircle className="w-5 h-5 text-red-600" />}
          <span>Supabase Connection Test</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h4 className="font-medium mb-2">Connection Status:</h4>
          <Badge
            variant={
              connectionStatus === "success" ? "default" : connectionStatus === "error" ? "destructive" : "secondary"
            }
          >
            {connectionStatus === "testing" && "Testing..."}
            {connectionStatus === "success" && "Connected Successfully"}
            {connectionStatus === "error" && "Connection Failed"}
          </Badge>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        <div>
          <h4 className="font-medium mb-2">Database Tables ({tables.length}):</h4>
          <div className="grid grid-cols-2 gap-2">
            {tables.map((table) => (
              <Badge key={table} variant="outline" className="justify-start">
                {table}
              </Badge>
            ))}
          </div>
          {tables.length === 0 && (
            <p className="text-gray-500 text-sm">No tables found. Please run the database setup script.</p>
          )}
        </div>

        <div>
          <h4 className="font-medium mb-2">Admin User:</h4>
          <div className="flex items-center space-x-2">
            <Badge variant={adminExists ? "default" : "secondary"}>
              {adminExists ? "Admin exists" : "Admin not found"}
            </Badge>
            {!adminExists && tables.includes("users") && (
              <Button size="sm" onClick={createAdminUser}>
                Create Admin
              </Button>
            )}
          </div>
        </div>

        <div className="pt-4 border-t">
          <h4 className="font-medium mb-2">Next Steps:</h4>
          <ol className="text-sm space-y-1 text-gray-600">
            <li>1. {tables.length > 0 ? "✅" : "❌"} Run database setup script</li>
            <li>2. {adminExists ? "✅" : "❌"} Create admin user</li>
            <li>3. Test admin login at /admin/login</li>
            <li>4. Test membership request flow</li>
          </ol>
        </div>

        <Button onClick={testConnection} className="w-full">
          Refresh Connection Test
        </Button>
      </CardContent>
    </Card>
  )
}
