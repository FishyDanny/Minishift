import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Typography,
  Button,
  Stack,
  Alert,
  Divider,
  Box,
} from "@mui/material";
import axios from "axios";
import { BACKEND_URL } from "../config";
import { getUser } from "../helpers/session";
import ShiftCalendar from "../components/ShiftCalendar";

export default function Dashboard() {
  const navigate = useNavigate();
  const [invite, setInvite] = useState<{
    code: string;
    expiresAt: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const u = getUser();

  useEffect(() => {
    console.log(u)
    if (!u) navigate("/", { replace: true });
  }, [u, navigate]);

  if (!u) return null;

  // const genCode = async () => {
  //   setLoading(true);
  //   try {
  //     const res = await axios.post(`${BACKEND_URL}/auth/generate-code`, {
  //       userId: u.id,
  //     });
  //     setInvite({ code: res.data.code, expiresAt: res.data.expiresAt });
  //   } catch (err: any) {
  //     setInvite(null);
  //     alert(err?.response?.data?.error ?? "Failed to generate code.");
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  return (
    <Container sx={{ py: 6 }}>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      {/* {u.role === "admin" && (
        <Box sx={{ mb: 4 }}>
          <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
            <Button variant="contained" onClick={genCode} disabled={loading}>
              {loading ? "Generating…" : "Generate Invite Code"}
            </Button>
          </Stack>

          {invite && (
            <Alert severity="success">
              Invite Code: <b>{invite.code}</b> — expires:{" "}
              {new Date(invite.expiresAt).toLocaleString()}
            </Alert>
          )}
        </Box>
      )} */}

      <Divider sx={{ my: 4 }} />

      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
        Shift Calendar
      </Typography>
      <ShiftCalendar />
    </Container>
  );
}
