"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

export async function getDefaultAccount() {
  try {
    const cookieStore = await cookies();
    const cuentaId = cookieStore.get("cuentaDefaultId")?.value || null;
    return { success: true, cuentaDefaultId: cuentaId };
  } catch (error) {
    console.error("Error getting default account:", error);
    return { success: false, error: "Failed to get default account" };
  }
}

export async function setDefaultAccount(cuentaId: string | null) {
  try {
    const cookieStore = await cookies();
    if (cuentaId) {
      cookieStore.set("cuentaDefaultId", cuentaId, { maxAge: 31536000, path: "/" }); // 1 year
    } else {
      cookieStore.delete("cuentaDefaultId");
    }
    
    revalidatePath("/dashboard", "layout");

    return { success: true };
  } catch (error) {
    console.error("Error setting default account:", error);
    return { success: false, error: "Failed to set default account" };
  }
}
