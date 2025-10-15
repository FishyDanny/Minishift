import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Typography,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Box,
  Avatar,
  Stack,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import BusinessIcon from "@mui/icons-material/Business";
import WorkIcon from "@mui/icons-material/Work";
import { getUser } from "../helpers/session";
import ShiftCalendar from "../components/ShiftCalendar";

export default function Dashboard() {
  const navigate = useNavigate();
  const u = getUser();

  useEffect(() => {
    if (!u) navigate("/", { replace: true });
    console.log(u);
  }, [u, navigate]);

  if (!u) return null;

  return (
    <Container sx={{ py: 6 }}>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      {/* Profile Details Section */}
      <Accordion
        sx={{
          mb: 4,
          borderRadius: 2,
          boxShadow: 3,
          "&:before": { display: "none" },
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMoreIcon />}
          sx={{
            backgroundColor: "#f5f5f5",
            borderRadius: "8px 8px 0 0",
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Profile Details
          </Typography>
        </AccordionSummary>

        <AccordionDetails>
          <Stack spacing={2} alignItems="flex-start">
            <Box display="flex" alignItems="center" gap={2}>
              <Avatar sx={{ bgcolor: "primary.main" }}>
                <PersonIcon />
              </Avatar>
              <Box>
                <Typography variant="subtitle1" fontWeight="bold">
                  {u.first_name} {u.last_name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  ID: {u.id}
                </Typography>
              </Box>
            </Box>

            <Box display="flex" alignItems="center" gap={1.5}>
              <EmailIcon color="action" />
              <Typography>{u.email}</Typography>
            </Box>

            <Box display="flex" alignItems="center" gap={1.5}>
              <BusinessIcon color="action" />
              <Typography>{u.company_name}</Typography>
            </Box>

            <Box display="flex" alignItems="center" gap={1.5}>
              <WorkIcon color="action" />
              <Typography sx={{ textTransform: "capitalize" }}>
                {u.role}
              </Typography>
            </Box>
          </Stack>
        </AccordionDetails>
      </Accordion>

      <Divider sx={{ my: 4 }} />

      <Typography variant="h5" gutterBottom sx={{ mb: 3 }}>
        Shift Calendar
      </Typography>
      <ShiftCalendar />
    </Container>
  );
}
