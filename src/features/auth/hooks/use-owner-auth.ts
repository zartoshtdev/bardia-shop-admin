"use client";

import { useMutation } from "@tanstack/react-query";

import { ownerAuthApi } from "../api/owner-auth-api";

export function useOwnerLogin() {
  return useMutation({
    mutationFn: ownerAuthApi.login,
  });
}

export function useOwnerOtpRequest() {
  return useMutation({
    mutationFn: ownerAuthApi.requestOtp,
  });
}

export function useOwnerSetPassword() {
  return useMutation({
    mutationFn: ownerAuthApi.setPassword,
  });
}

export function useOwnerLogout() {
  return useMutation({
    mutationFn: ownerAuthApi.logout,
  });
}