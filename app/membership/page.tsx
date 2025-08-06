"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import BottomNav from "@/components/bottom-nav"
import { supabase } from "@/lib/supabase"
import { toast } from "sonner"
import {
  Crown,
  Check,
  Zap,
  Gift,
  TrendingUp,
  Shield,
  Headphones,
  Upload,
  CreditCard,
  Copy,
  Smartphone,
} from "lucide-react"
import Image from "next/image"

interface PaymentMethod {
  id: string
  name: string
  upi_id: string
  qr_code: string
  icon: string
}

const paymentMethods: PaymentMethod[] = [
  {
    id: "upi",
    name: "UPI",
    upi_id: "earnmax@paytm",
    qr_code: "/placeholder.svg?height=300&width=300&text=UPI+QR+Code+₹100",
    icon: "💳",
  },
  {
    id: "paytm",
    name: "Paytm",
    upi_id: "earnmax@paytm",
    qr_code: "/placeholder.svg?height=300&width=300&text=Paytm+QR+Code+₹100",
    icon: "📱",
  },
  {
    id: "gpay",
    name: "Google Pay",
    upi_id: "earnmax@gpay",
    qr_code: "/placeholder.svg?height=300&width=300&text=GPay+QR+Code+₹100",
    icon: "🔵",
  },
  {
    id: "phonepe",
    name: "PhonePe",
    upi_id: "earnmax@phonepe",
    qr_code: "/placeholder.svg?height=300&width=300&text=PhonePe+QR+Code+₹100",
    icon: "🟣",
  },
]

export default function MembershipPage() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [purchasing, setPurchasing] = useState(false)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("upi")
  const [utrNumber, setUtrNumber] = useState("")
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null)
  const [notes, setNotes] = useState("")
  const router = useRouter()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      // Check for temporary session first
      const tempSession = localStorage.getItem("temp_user_session")
      let userId = null

      if (tempSession) {
        const tempUser = JSON.parse(tempSession)
        userId = tempUser.id
      } else {
        const {
          data: { session },
        } = await supabase.auth.getSession()
        if (!session) {
          router.push("/auth/login")
          return
        }
        userId = session.user.id
      }

      // Fetch user data
      const { data: userData, error: userError } = await supabase.from("users").select("*").eq("id", userId).single()

      if (userError) {
        console.error("Error fetching user:", userError)
        toast.error("Failed to load user data")
        return
      }

      setUser(userData)
    } catch (error) {
      console.error("Error in fetchData:", error)
      toast.error("Failed to load membership data")
    } finally {
      setLoading(false)
    }
  }

  const copyUpiId = (upiId: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(upiId)
        .then(() => {
          toast.success("UPI ID copied to clipboard!")
        })
        .catch(() => {
          // Fallback for older browsers
          fallbackCopyTextToClipboard(upiId)
        })
    } else {
      fallbackCopyTextToClipboard(upiId)
    }
  }

  const fallbackCopyTextToClipboard = (text: string) => {
    const textArea = document.createElement("textarea")
    textArea.value = text
    textArea.style.top = "0"
    textArea.style.left = "0"
    textArea.style.position = "fixed"
    textArea.style.opacity = "0"

    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()

    try {
      const successful = document.execCommand("copy")
      if (successful) {
        toast.success("UPI ID copied to clipboard!")
      } else {
        toast.error("Failed to copy UPI ID")
      }
    } catch (err) {
      toast.error("Failed to copy UPI ID")
    }

    document.body.removeChild(textArea)
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        // 5MB limit
        toast.error("File size should be less than 5MB")
        return
      }
      setPaymentScreenshot(file)
      toast.success("Screenshot selected successfully!")
    }
  }

  const handlePurchaseMembership = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!user) {
      toast.error("User data not loaded")
      return
    }

    if (!utrNumber.trim()) {
      toast.error("Please enter UTR/Transaction ID")
      return
    }

    if (utrNumber.trim().length < 8) {
      toast.error("UTR/Transaction ID should be at least 8 characters")
      return
    }

    if (!paymentScreenshot) {
      toast.error("Please upload payment screenshot")
      return
    }

    setPurchasing(true)

    try {
      console.log("Submitting membership request for user:", user.id)

      // Create screenshot URL (in a real app, you'd upload to storage)
      const screenshotUrl = `payment_screenshots/${Date.now()}_${paymentScreenshot.name}`

      // Create membership request
      const membershipData = {
        user_id: user.id,
        amount: 100.0,
        payment_method: selectedPaymentMethod,
        utr_number: utrNumber.trim(),
        payment_screenshot_url: screenshotUrl,
        status: "pending",
      }

      console.log("Inserting membership request:", membershipData)

      const { data: insertedData, error: insertError } = await supabase
        .from("membership_requests")
        .insert(membershipData)
        .select()

      if (insertError) {
        console.error("Insert error:", insertError)
        throw new Error(`Failed to submit request: ${insertError.message}`)
      }

      console.log("Membership request inserted successfully:", insertedData)

      // Add transaction record for tracking
      const transactionData = {
        user_id: user.id,
        type: "membership_request",
        amount: -100.0,
        status: "pending",
        description: `Membership payment request via ${selectedPaymentMethod.toUpperCase()}`,
        utr_number: utrNumber.trim(),
      }

      const { error: transactionError } = await supabase.from("transactions").insert(transactionData)

      if (transactionError) {
        console.error("Transaction error:", transactionError)
        // Don't fail the whole process for transaction logging
      }

      toast.success("Membership request submitted successfully! Please wait for admin approval.")

      // Clear form
      setUtrNumber("")
      setPaymentScreenshot(null)
      setNotes("")

      // Redirect to profile after a short delay
      setTimeout(() => {
        router.push("/profile")
      }, 2000)
    } catch (error: any) {
      console.error("Membership request error:", error)
      toast.error(error.message || "Failed to submit membership request. Please try again.")
    } finally {
      setPurchasing(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pb-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (user?.is_member) {
    return (
      <div className="min-h-screen bg-gray-50 pb-20">
        <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white p-6 rounded-b-3xl">
          <div className="text-center">
            <Crown className="w-16 h-16 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Premium Member</h1>
            <p className="text-yellow-100">You're already enjoying premium benefits!</p>
          </div>
        </div>

        <div className="p-6">
          <Card>
            <CardContent className="p-6 text-center">
              <h3 className="text-xl font-bold mb-4">Your Premium Benefits</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-center space-x-2">
                  <Check className="w-5 h-5 text-green-600" />
                  <span>2x rewards on all tasks</span>
                </div>
                <div className="flex items-center justify-center space-x-2">
                  <Check className="w-5 h-5 text-green-600" />
                  <span>Priority customer support</span>
                </div>
                <div className="flex items-center justify-center space-x-2">
                  <Check className="w-5 h-5 text-green-600" />
                  <span>Exclusive premium tasks</span>
                </div>
                <div className="flex items-center justify-center space-x-2">
                  <Check className="w-5 h-5 text-green-600" />
                  <span>Lifetime membership</span>
                </div>
              </div>
              <Button onClick={() => router.push("/dashboard")} className="mt-6 w-full">
                Back to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>

        <BottomNav />
      </div>
    )
  }

  const selectedMethod = paymentMethods.find((method) => method.id === selectedPaymentMethod)

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white p-6 rounded-b-3xl">
        <div className="text-center">
          <Crown className="w-16 h-16 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Upgrade to Premium</h1>
          <p className="text-yellow-100">Pay online and get instant premium access</p>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Pricing Card */}
        <Card className="border-2 border-yellow-400">
          <CardHeader className="text-center bg-gradient-to-r from-yellow-50 to-orange-50">
            <CardTitle className="text-2xl flex items-center justify-center">
              <Crown className="w-6 h-6 mr-2 text-yellow-600" />
              Premium Membership
            </CardTitle>
            <div className="text-4xl font-bold text-orange-600">₹100</div>
            <Badge className="bg-green-600">Lifetime Access</Badge>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <Zap className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <p className="font-medium">2x Rewards on All Tasks</p>
                  <p className="text-sm text-gray-500">Double your earnings on every completed task</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <Gift className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium">Exclusive Premium Tasks</p>
                  <p className="text-sm text-gray-500">Access to high-paying premium tasks</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <p className="font-medium">Higher Spin Rewards</p>
                  <p className="text-sm text-gray-500">Better chances at premium spin rewards</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                  <Headphones className="w-4 h-4 text-red-600" />
                </div>
                <div>
                  <p className="font-medium">Priority Support</p>
                  <p className="text-sm text-gray-500">Get faster response from our support team</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                  <Shield className="w-4 h-4 text-yellow-600" />
                </div>
                <div>
                  <p className="font-medium">Lifetime Access</p>
                  <p className="text-sm text-gray-500">One-time payment, lifetime benefits</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CreditCard className="w-5 h-5 mr-2" />
              Online Payment - ₹100
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={selectedPaymentMethod} onValueChange={setSelectedPaymentMethod}>
              <TabsList className="grid w-full grid-cols-4">
                {paymentMethods.map((method) => (
                  <TabsTrigger key={method.id} value={method.id} className="text-xs">
                    {method.icon} {method.name}
                  </TabsTrigger>
                ))}
              </TabsList>

              {paymentMethods.map((method) => (
                <TabsContent key={method.id} value={method.id} className="space-y-4">
                  <div className="text-center">
                    <h3 className="font-medium mb-4 flex items-center justify-center">
                      <Smartphone className="w-5 h-5 mr-2" />
                      Pay ₹100 via {method.name}
                    </h3>

                    {/* QR Code */}
                    <div className="flex justify-center mb-4">
                      <div className="p-4 bg-white border-2 border-gray-200 rounded-lg shadow-lg">
                        <Image
                          src={method.qr_code || "/placeholder.svg"}
                          alt={`${method.name} QR Code`}
                          width={250}
                          height={250}
                          className="mx-auto"
                        />
                      </div>
                    </div>

                    {/* UPI ID */}
                    <div className="bg-blue-50 p-4 rounded-lg mb-4">
                      <p className="text-sm text-gray-600 mb-2">UPI ID:</p>
                      <div className="flex items-center justify-center space-x-2">
                        <code className="bg-white px-3 py-2 rounded border text-lg font-mono">{method.upi_id}</code>
                        <Button size="sm" variant="outline" onClick={() => copyUpiId(method.upi_id)}>
                          <Copy className="w-4 h-4 mr-1" />
                          Copy
                        </Button>
                      </div>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-lg">
                      <p className="text-lg font-bold text-orange-600 mb-2">Amount: ₹100</p>
                      <p className="text-sm text-gray-600">Scan QR code or use UPI ID to pay exactly ₹100</p>
                    </div>
                  </div>
                </TabsContent>
              ))}
            </Tabs>

            <form onSubmit={handlePurchaseMembership} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="utr">UTR/Transaction ID *</Label>
                <Input
                  id="utr"
                  type="text"
                  placeholder="Enter 12-digit UTR or Transaction ID"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  required
                  minLength={8}
                />
                <p className="text-xs text-gray-500">Find this in your payment app after successful payment</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="screenshot">Payment Screenshot *</Label>
                <div className="flex items-center space-x-2">
                  <Input
                    id="screenshot"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    required
                    className="flex-1"
                  />
                  <Upload className="w-5 h-5 text-gray-400" />
                </div>
                {paymentScreenshot && <p className="text-sm text-green-600">✓ {paymentScreenshot.name} selected</p>}
                <p className="text-xs text-gray-500">Upload screenshot showing successful payment (Max 5MB)</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional information about your payment..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Payment Steps:</h4>
                <ol className="text-sm text-gray-600 space-y-1">
                  <li>1. Open your payment app ({selectedMethod?.name})</li>
                  <li>
                    2. Scan the QR code above OR use UPI ID: <strong>{selectedMethod?.upi_id}</strong>
                  </li>
                  <li>
                    3. Pay exactly <strong>₹100</strong>
                  </li>
                  <li>4. Take screenshot of payment success page</li>
                  <li>5. Enter UTR/Transaction ID and upload screenshot</li>
                  <li>6. Submit for admin verification</li>
                </ol>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
                disabled={purchasing}
              >
                {purchasing ? "Submitting..." : "Submit Payment for Verification"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <BottomNav />
    </div>
  )
}
