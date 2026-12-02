// Google Material Symbols mail/close geometry copied from installed @expo/material-symbols XML.
// Apache2.0, Google LLC: https://github.com/google/material-design-icons/blob/master/LICENSE
package com.margelo.nitro.app.pagesplatform
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp
internal object AuthMaterialIcons {
 private fun icon(name:String,path:String)=ImageVector.Builder(name,24.dp,24.dp,960f,960f).addPath(addPathNodes(path),fill=androidx.compose.ui.graphics.SolidColor(Color.White)).build()
 val mail=icon("mail","M160,800Q127,800 103.5,776.5Q80,753 80,720L80,240Q80,207 103.5,183.5Q127,160 160,160L800,160Q833,160 856.5,183.5Q880,207 880,240L880,720Q880,753 856.5,776.5Q833,800 800,800L160,800ZM480,520L160,320L160,720Q160,720 160,720Q160,720 160,720L800,720Q800,720 800,720Q800,720 800,720L800,320L480,520ZM480,440L800,240L160,240L480,440ZM160,320L160,240L160,240L160,320L160,720Q160,720 160,720Q160,720 160,720L160,720Q160,720 160,720Q160,720 160,720L160,320Z")
 val close=icon("close","M256,760L200,704L424,480L200,256L256,200L480,424L704,200L760,256L536,480L760,704L704,760L480,536L256,760Z")
}
