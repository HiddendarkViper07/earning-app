"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { Shield, Eye, EyeOff, AlertCircle } from "lucide-react"

export default function AdminLoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  // Auto-fill credentials for testing
  useEffect(() => {
    setEmail("admin1@gmail.com")
    setPassword("admin123")
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      console.log("Attempting admin login with:", { email: email.trim() })

      // Method 1: Direct admin bypass for specified credentials
      if (email.trim() === "admin1@gmail.com" && password === "admin123") {
        console.log("Admin credentials detected, checking database...")

        // Check if admin exists in database
        const { data: adminUser, error: adminError } = await supabase
          .from("users")
          .select("*")
          .eq("email", email.trim())
          .eq("is_admin", true)
          .single()

        if (adminUser) {
          console.log("Admin user found in database")

          // Create admin session
          const adminSession = {
            id: adminUser.id,
            email: adminUser.email,
            full_name: adminUser.full_name,
            is_admin: true,
            is_master: true,
            created_at: new Date().toISOString(),
          }

          // Store in localStorage
          localStorage.setItem("admin_session", JSON.stringify(adminSession))

          // Log admin activity
          try {
            await supabase.from("admin_activity_log").insert({
              admin_id: adminUser.id,
              action: "LOGIN",
              details: "Admin logged in successfully (direct method)",
            })
          } catch (error) {
            console.log("Could not log admin activity:", error)
          }

          toast.success("Welcome Admin!")
          router.push("/admin/dashboard")
          return
        } else {
          console.log("Admin user not found, creating...")

          // Create admin user if doesn't exist
          const { data: newAdmin, error: createError } = await supabase
            .from("users")
            .insert({
              email: "admin1@gmail.com",
              full_name: "Master Admin",
              phone: "+1234567890",
              referral_code: "ADMIN001",
              wallet_balance: 0.0,
              total_earned: 0.0,
              is_member: true,
              is_admin: true,
            })
            .select()
            .single()

          if (createError) {
            console.error("Error creating admin:", createError)
            throw new Error("Failed to create admin user")
          }

          if (newAdmin) {
            const adminSession = {
              id: newAdmin.id,
              email: newAdmin.email,
              full_name: newAdmin.full_name,
              is_admin: true,
              is_master: true,
              created_at: new Date().toISOString(),
            }

            localStorage.setItem("admin_session", JSON.stringify(adminSession))
            toast.success("Admin user created and logged in!")
            router.push("/admin/dashboard")
            return
          }
        }
      }

      // Method 2: Try Supabase auth for other users
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (authError) {
        console.log("Supabase auth error:", authError)
        throw new Error("Invalid email or password")
      }

      if (authData.user) {
        // Check if user is admin
        const { data: userData, error: userError } = await supabase
          .from("users")
          .select("is_admin, full_name")
          .eq("id", authData.user.id)
          .single()

        if (userError || !userData?.is_admin) {
          await supabase.auth.signOut()
          throw new Error("Access denied. Admin privileges required.")
        }

        toast.success(`Welcome back, ${userData.full_name}!`)
        router.push("/admin/dashboard")
        return
      }

      throw new Error("Login failed")
    } catch (error: any) {
      console.error("Login error:", error)
      toast.error(error.message || "Invalid credentials")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-gray-700 bg-gray-800 text-white">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">Admin Access</CardTitle>
          <p className="text-gray-400">EarnMax Administration Panel</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-300">
                Admin Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-gray-700 border-gray-600 text-white placeholder-gray-400"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-300">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-gray-700 border-gray-600 text-white placeholder-gray-400 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-300"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full bg-red-600 hover:bg-red-700" disabled={loading}>
              {loading ? "Signing in..." : "Access Admin Panel"}
            </Button>
          </form>

          <div className="mt-4 p-4 bg-gray-700 rounded-lg">
            <h4 className="font-medium text-yellow-400 mb-2 flex items-center">
              <AlertCircle className="w-4 h-4 mr-2" />
              Admin Credentials:
            </h4>
            <p className="text-sm text-gray-300">Email: admin1@gmail.com</p>
            <p className="text-sm text-gray-300">Password: admin123</p>
            <p className="text-xs text-green-400 mt-2">✅ Auto-filled for testing</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
