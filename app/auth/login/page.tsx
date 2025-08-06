"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import { Eye, EyeOff, Mail, Lock, Shield } from "lucide-react"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Check for admin credentials first
      if (email.trim() === "admin1@gmail.com" && password === "admin123") {
        console.log("Admin login detected")

        // Check if admin exists in database
        const { data: adminUser, error: adminError } = await supabase
          .from("users")
          .select("*")
          .eq("email", email.trim())
          .eq("is_admin", true)
          .single()

        if (adminUser) {
          // Update last login
          await supabase
            .from("users")
            .update({
              last_login: new Date().toISOString(),
              login_count: (adminUser.login_count || 0) + 1,
            })
            .eq("id", adminUser.id)

          // Log admin activity
          await supabase.from("admin_activity_log").insert({
            admin_id: adminUser.id,
            action: "LOGIN",
            details: "Admin logged in through user login system",
          })

          // Create admin session
          const adminSession = {
            id: adminUser.id,
            email: adminUser.email,
            full_name: adminUser.full_name,
            is_admin: true,
            is_master: true,
            user_data: adminUser,
            created_at: new Date().toISOString(),
          }

          localStorage.setItem("admin_session", JSON.stringify(adminSession))
          toast.success("Welcome Admin! Redirecting to admin panel...")

          setTimeout(() => {
            router.push("/admin/dashboard")
          }, 1000)
          return
        } else {
          // Create admin user if doesn't exist
          const { data: newAdmin, error: createError } = await supabase
            .from("users")
            .insert({
              email: "admin1@gmail.com",
              full_name: "Master Admin",
              phone: "+91-9876543210",
              referral_code: "ADMIN001",
              wallet_balance: 0.0,
              total_earned: 0.0,
              is_member: true,
              is_admin: true,
              status: "active",
              login_count: 1,
              last_login: new Date().toISOString(),
            })
            .select()
            .single()

          if (newAdmin) {
            const adminSession = {
              id: newAdmin.id,
              email: newAdmin.email,
              full_name: newAdmin.full_name,
              is_admin: true,
              is_master: true,
              user_data: newAdmin,
              created_at: new Date().toISOString(),
            }

            localStorage.setItem("admin_session", JSON.stringify(adminSession))
            toast.success("Admin account created! Redirecting to admin panel...")

            setTimeout(() => {
              router.push("/admin/dashboard")
            }, 1000)
            return
          }
        }
      }

      // Regular user login through Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error

      // Check if user exists in our users table
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("*")
        .eq("id", data.user.id)
        .single()

      if (userData) {
        // Update last login
        await supabase
          .from("users")
          .update({
            last_login: new Date().toISOString(),
            login_count: (userData.login_count || 0) + 1,
          })
          .eq("id", userData.id)

        // Log user activity
        await supabase.from("user_activity_log").insert({
          user_id: userData.id,
          activity_type: "LOGIN",
          description: "User logged in successfully",
        })

        // Check if user is admin
        if (userData.is_admin) {
          const adminSession = {
            id: userData.id,
            email: userData.email,
            full_name: userData.full_name,
            is_admin: true,
            user_data: userData,
            created_at: new Date().toISOString(),
          }

          localStorage.setItem("admin_session", JSON.stringify(adminSession))
          toast.success("Welcome Admin!")
          router.push("/admin/dashboard")
        } else {
          toast.success("Login successful!")
          router.push("/dashboard")
        }
      } else {
        toast.success("Login successful!")
        router.push("/dashboard")
      }
    } catch (error: any) {
      toast.error(error.message || "Login failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-0 bg-white/95 backdrop-blur-sm">
        <CardHeader className="text-center pb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
            <span className="text-3xl font-bold text-white">₹</span>
          </div>
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Welcome Back
          </CardTitle>
          <CardDescription className="text-gray-600 text-lg">Sign in to your EarnMax account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-700 font-medium">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-11 h-12 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-gray-700 font-medium">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-11 pr-11 h-12 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {/* Admin Login Hint */}
            {email === "admin1@gmail.com" && (
              <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Shield className="w-5 h-5 text-red-600" />
                  <span className="text-red-800 font-medium">Admin Login Detected</span>
                </div>
                <p className="text-red-700 text-sm mt-1">You will be redirected to the admin panel after login.</p>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold shadow-lg transition-all duration-200 transform hover:scale-[1.02]"
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Signing in...</span>
                </div>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-gray-600">
              {"Don't have an account? "}
              <Link
                href="/auth/register"
                className="text-blue-600 hover:text-blue-700 font-semibold hover:underline transition-colors"
              >
                Sign up now
              </Link>
            </p>
          </div>

          {/* Admin Credentials Display */}
          <div className="mt-6 p-4 bg-gradient-to-r from-gray-50 to-blue-50 rounded-lg border border-gray-200">
            <h4 className="font-semibold text-gray-800 mb-2 flex items-center">
              <Shield className="w-4 h-4 mr-2 text-blue-600" />
              Admin Access
            </h4>
            <div className="text-sm text-gray-700 space-y-1">
              <p>
                <span className="font-medium">Email:</span> admin1@gmail.com
              </p>
              <p>
                <span className="font-medium">Password:</span> admin123
              </p>
            </div>
            <p className="text-xs text-blue-600 mt-2">Use these credentials to access the admin panel</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
